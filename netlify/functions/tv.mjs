import {
  DEMO_CLIPS,
  PRICE,
  buildSubscriptionForm,
  bunnyConfigured,
  bunnyEmbedUrl,
  checkPassword,
  connectTv,
  clearCookie,
  hashPassword,
  isActive,
  json,
  loadCatalogue,
  memberKey,
  members,
  normEmail,
  payfastConfig,
  publicMember,
  readJson,
  readSession,
  sessionCookie,
} from "../lib/tv.mjs";

// Public members' TV API, reached at /api/tv/<action> (see public/_redirects).
export const handler = async (event) => {
  connectTv(event);
  const action = (event.path || "").replace(/\/+$/, "").split("/").pop();
  try {
    switch (action) {
      case "catalogue":
        return await catalogue(event);
      case "me":
        return await me(event);
      case "signup":
        return await signup(event);
      case "login":
        return await login(event);
      case "logout":
        return json(200, { ok: true }, { "Set-Cookie": clearCookie() });
      case "pay":
        return await pay(event);
      case "play":
        return await play(event);
      default:
        return json(404, { error: "Not found" });
    }
  } catch (error) {
    console.error("tv error", error);
    return json(500, { error: "Something went wrong. Please try again." });
  }
};

async function currentMember(event) {
  const id = readSession(event);
  if (!id) return null;
  return await members().get(id, { type: "json" });
}

async function catalogue(event) {
  const { videos, sample } = await loadCatalogue();
  const member = await currentMember(event);
  const list = [...videos]
    .sort((a, b) => (a.series || "").localeCompare(b.series || "") || (a.order ?? 0) - (b.order ?? 0))
    .map((v) => ({
      id: v.id,
      title: v.title,
      series: v.series || "Episodes",
      description: v.description || "",
      thumbnail: v.thumbnail || "",
      free: !!v.free,
      featured: !!v.featured,
      order: v.order ?? 0,
    }));
  return json(200, {
    videos: list,
    sample,
    price: PRICE,
    demo: !bunnyConfigured(),
    payments: payfastConfig().mode,
    member: publicMember(member),
  });
}

async function me(event) {
  return json(200, { member: publicMember(await currentMember(event)) });
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 100;
}

async function signup(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  const body = readJson(event) || {};
  const name = String(body.name || "").trim().slice(0, 100);
  const email = normEmail(body.email);
  const password = String(body.password || "");
  if (!name) return json(400, { error: "Please enter your name." });
  if (!validEmail(email)) return json(400, { error: "Please enter a valid email address." });
  if (password.length < 8) return json(400, { error: "Choose a password of at least 8 characters." });

  const cfg = payfastConfig();
  if (!cfg.merchantId || !cfg.merchantKey) return json(503, { error: "Subscriptions are not open yet." });

  const id = memberKey(email);
  const store = members();
  const existing = await store.get(id, { type: "json" });
  if (existing) {
    if (!checkPassword(password, existing.passwordHash)) {
      return json(409, { error: "This email already has an account. Sign in instead." });
    }
    if (isActive(existing)) {
      return json(200, { ok: true, active: true, member: publicMember(existing) }, { "Set-Cookie": sessionCookie(id) });
    }
  }
  const now = new Date().toISOString();
  const member = existing
    ? { ...existing, name, updatedAt: now }
    : { id, name, email, passwordHash: hashPassword(password), status: "pending", paidUntil: null, createdAt: now, updatedAt: now, payments: [] };
  await store.setJSON(id, member);
  return json(200, { ok: true, payfast: buildSubscriptionForm(member, event) }, { "Set-Cookie": sessionCookie(id) });
}

async function login(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  const body = readJson(event) || {};
  const email = normEmail(body.email);
  const id = memberKey(email);
  const member = await members().get(id, { type: "json" });
  if (!member || !checkPassword(String(body.password || ""), member.passwordHash)) {
    return json(401, { error: "That email and password do not match." });
  }
  return json(200, { ok: true, member: publicMember(member) }, { "Set-Cookie": sessionCookie(id) });
}

// Signed-in member who has not paid (or whose subscription ended) gets a fresh PayFast form.
async function pay(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  const member = await currentMember(event);
  if (!member) return json(401, { error: "Please sign in first." });
  if (isActive(member)) return json(200, { ok: true, active: true });
  return json(200, { ok: true, payfast: buildSubscriptionForm(member, event) });
}

async function play(event) {
  const id = event.queryStringParameters?.id || "";
  const { videos } = await loadCatalogue();
  const index = videos.findIndex((v) => v.id === id);
  const video = videos[index];
  if (!video) return json(404, { error: "Video not found." });
  if (!video.free) {
    const member = await currentMember(event);
    if (!member) return json(401, { error: "Sign in to watch.", reason: "signin" });
    if (!isActive(member)) return json(402, { error: "Your membership is not active.", reason: "subscribe" });
  }
  if (bunnyConfigured() && video.bunnyId) {
    return json(200, { kind: "embed", url: bunnyEmbedUrl(video.bunnyId), title: video.title });
  }
  return json(200, { kind: "file", url: DEMO_CLIPS[Math.max(index, 0) % DEMO_CLIPS.length], title: video.title, demo: true });
}
