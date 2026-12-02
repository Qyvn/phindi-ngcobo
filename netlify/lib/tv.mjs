// Shared helpers for the members' TV channel functions (tv, payfast-itn, ops-tv).
// Everything that differs between sandbox and live comes from environment variables.
import crypto from "node:crypto";
import { connectLambda, getStore } from "@netlify/blobs";

export const PRICE = (process.env.TV_PRICE || "149.00").trim();

export function json(status, body, extraHeaders = {}) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders },
    body: JSON.stringify(body),
  };
}

export function readBody(event) {
  const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body || "";
  return raw;
}

export function readJson(event) {
  try {
    return JSON.parse(readBody(event) || "null");
  } catch {
    return null;
  }
}

// Lambda-style functions get Blobs access through event.blobs. connectLambda() does not pass on the
// uncached edge URL, so we keep it here to read members and the catalogue with strong consistency
// (a payment or an edit in /ops/ shows straight away instead of up to a minute later).
let uncachedEdgeURL;
export function connectTv(event) {
  connectLambda(event);
  try {
    uncachedEdgeURL = JSON.parse(Buffer.from(event.blobs || "", "base64").toString("utf8")).url_uncached || undefined;
  } catch {
    uncachedEdgeURL = undefined;
  }
}
const store = (name) =>
  getStore(uncachedEdgeURL ? { name, consistency: "strong", uncachedEdgeURL } : { name });
export const members = () => store("members");
export const tvStore = () => store("tv");
export const verseStore = () => store("verses");

export function normEmail(email) {
  return String(email || "").trim().toLowerCase();
}

/** Blob key / member id for an email address. */
export function memberKey(email) {
  return crypto.createHash("sha256").update(normEmail(email)).digest("hex").slice(0, 32);
}

// ---------- passwords (scrypt) ----------
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function checkPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const [kind, n, saltB64, hashB64] = stored.split("$");
  if (kind !== "scrypt") return false;
  const expected = Buffer.from(hashB64, "base64");
  const got = crypto.scryptSync(String(password), Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: 8,
    p: 1,
  });
  return crypto.timingSafeEqual(expected, got);
}

// ---------- session cookie (HMAC-signed) ----------
const COOKIE = "tv_session";
const SESSION_DAYS = 30;

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

export function sessionCookie(memberId) {
  const secret = process.env.TV_SESSION_SECRET;
  if (!secret) throw new Error("TV_SESSION_SECRET not set");
  const payload = b64url(JSON.stringify({ m: memberId, x: Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400 }));
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${COOKIE}=${payload}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function readSession(event) {
  const secret = process.env.TV_SESSION_SECRET;
  if (!secret) return null;
  const header = event.headers?.cookie || event.headers?.Cookie || "";
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!match) return null;
  const [payload, sig] = match.slice(COOKIE.length + 1).split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.m || data.x < Date.now() / 1000) return null;
    return data.m;
  } catch {
    return null;
  }
}

export function isActive(member) {
  return !!member && member.status === "active" && !!member.paidUntil && new Date(member.paidUntil).getTime() > Date.now();
}

export function publicMember(m) {
  if (!m) return null;
  return {
    name: m.name,
    email: m.email,
    status: m.status,
    paidUntil: m.paidUntil || null,
    active: isActive(m),
  };
}

// ---------- PayFast ----------
export function payfastConfig() {
  const mode = (process.env.PAYFAST_MODE || "sandbox").trim().toLowerCase() === "live" ? "live" : "sandbox";
  return {
    mode,
    host: mode === "live" ? "www.payfast.co.za" : "sandbox.payfast.co.za",
    merchantId: (process.env.PAYFAST_MERCHANT_ID || "").trim(),
    merchantKey: (process.env.PAYFAST_MERCHANT_KEY || "").trim(),
    passphrase: (process.env.PAYFAST_PASSPHRASE || "").trim(),
  };
}

/** PHP urlencode(): spaces as '+', upper-case hex, only A-Z a-z 0-9 - _ . left as-is. */
export function phpUrlencode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*~]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, "+");
}

/** Signature for the checkout form: non-blank fields in the given order, trimmed, then &passphrase=. */
export function payfastFormSignature(fields, passphrase) {
  let s = fields
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .map(([k, v]) => `${k}=${phpUrlencode(String(v).trim())}`)
    .join("&");
  if (passphrase) s += `&passphrase=${phpUrlencode(passphrase.trim())}`;
  return crypto.createHash("md5").update(s).digest("hex");
}

export function siteUrl(event) {
  if (process.env.TV_SITE_URL) return process.env.TV_SITE_URL.replace(/\/$/, "");
  const host = event.headers?.host || event.headers?.Host;
  return `https://${host}`;
}

/** The ordered, signed field list PayFast's /eng/process expects for the monthly subscription. */
export function buildSubscriptionForm(member, event) {
  const cfg = payfastConfig();
  const base = siteUrl(event);
  const [first, ...rest] = String(member.name || "").trim().split(/\s+/);
  const fields = [
    ["merchant_id", cfg.merchantId],
    ["merchant_key", cfg.merchantKey],
    ["return_url", `${base}/tv/?welcome=1`],
    ["cancel_url", `${base}/tv/?cancelled=1`],
    ["notify_url", `${base}/api/payfast-itn`],
    ["name_first", first || ""],
    ["name_last", rest.join(" ")],
    ["email_address", member.email],
    ["m_payment_id", `${member.id}-${Date.now().toString(36)}`],
    ["amount", PRICE],
    ["item_name", "Phindi Ngcobo TV - monthly membership"],
    ["custom_str1", member.id],
    ["subscription_type", "1"],
    ["recurring_amount", PRICE],
    ["frequency", "3"],
    ["cycles", "0"],
  ].filter(([, v]) => String(v).trim() !== "");
  const signature = payfastFormSignature(fields, cfg.passphrase);
  return {
    action: `https://${cfg.host}/eng/process`,
    mode: cfg.mode,
    fields: [...fields.map(([k, v]) => [k, String(v).trim()]), ["signature", signature]],
  };
}

// ---------- catalogue ----------
// Shown on /tv/ until Phindi adds her own videos in /ops/.
export const SAMPLE_CATALOGUE = [
  { id: "s1", title: "Welcome to the channel", series: "Start here", description: "A short welcome from Phindi: what this channel is, who it is for, and how to walk through it with prayer.", free: true, order: 1 },
  { id: "s2", title: "Step 1: Counterfeit vs. real", series: "Steps to Freedom in Christ", description: "Renouncing past involvement with practices that are not of God, and choosing the truth.", order: 1 },
  { id: "s3", title: "Step 2: Deception vs. truth", series: "Steps to Freedom in Christ", description: "Recognising the lies we have believed and replacing them with what God says.", order: 2 },
  { id: "s4", title: "Step 3: Bitterness vs. forgiveness", series: "Steps to Freedom in Christ", description: "Why forgiveness sets you free, and how to forgive from the heart.", order: 3 },
  { id: "s5", title: "When you feel alone", series: "Healing hearts", description: "Comfort and practical steps for seasons of loneliness and grief.", order: 1 },
  { id: "s6", title: "Anxiety and the peace of God", series: "Healing hearts", description: "Philippians 4 for anxious minds, with a guided prayer.", order: 2 },
  { id: "s7", title: "Talking so your spouse can hear", series: "Marriage and family", description: "Gentle words, honest listening and praying together as a couple.", order: 1 },
  { id: "s8", title: "Raising children in faith", series: "Marriage and family", description: "Everyday habits that make faith real at home.", order: 2 },
];

// Public sample clips used only in DEMO mode (before Bunny Stream is connected):
// MDN's CC0 "flower" clip and the video.js "oceans" sample.
export const DEMO_CLIPS = [
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://vjs.zencdn.net/v/oceans.mp4",
];

export async function loadCatalogue() {
  const saved = await tvStore().get("catalogue", { type: "json" });
  const custom = Array.isArray(saved) && saved.length > 0;
  return { videos: custom ? saved : SAMPLE_CATALOGUE, sample: !custom };
}

export function bunnyConfigured() {
  return !!(process.env.BUNNY_LIBRARY_ID && process.env.BUNNY_TOKEN_KEY);
}

/** Signed Bunny Stream embed URL: token = SHA256_HEX(token_security_key + video_id + expires). */
export function bunnyEmbedUrl(videoId, ttlSeconds = 4 * 3600) {
  const lib = process.env.BUNNY_LIBRARY_ID.trim();
  const key = process.env.BUNNY_TOKEN_KEY.trim();
  const host = (process.env.BUNNY_EMBED_HOST || "player.mediadelivery.net").trim();
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token = crypto.createHash("sha256").update(key + videoId + expires).digest("hex");
  return `https://${host}/embed/${encodeURIComponent(lib)}/${encodeURIComponent(videoId)}?token=${token}&expires=${expires}&autoplay=true&preload=true&responsive=true`;
}
