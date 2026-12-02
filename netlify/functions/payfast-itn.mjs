import crypto from "node:crypto";
import { PRICE, members, payfastConfig, phpUrlencode, readBody, connectTv } from "../lib/tv.mjs";

// PayFast Instant Transaction Notification, reached at /api/payfast-itn.
// Checks: signature (with passphrase), merchant id, amount, and PayFast's own validate endpoint.
const PAID_DAYS = 35;

export const handler = async (event) => {
  connectTv(event);
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "POST only" };
  const cfg = payfastConfig();
  const raw = readBody(event);

  // Keep the posted order: PayFast signs fields in the order it sends them.
  const pairs = [];
  for (const part of raw.split("&")) {
    if (!part) continue;
    const i = part.indexOf("=");
    const k = decodeURIComponent((i < 0 ? part : part.slice(0, i)).replace(/\+/g, " "));
    const v = i < 0 ? "" : decodeURIComponent(part.slice(i + 1).replace(/\+/g, " "));
    pairs.push([k, v]);
  }
  const data = Object.fromEntries(pairs);
  const paramString = pairs
    .slice(0, pairs.findIndex(([k]) => k === "signature") === -1 ? pairs.length : pairs.findIndex(([k]) => k === "signature"))
    .map(([k, v]) => `${k}=${phpUrlencode(v)}`)
    .join("&");

  const fail = (reason) => {
    console.warn("payfast-itn rejected:", reason, data.m_payment_id || "", data.pf_payment_id || "");
    // 200 so PayFast stops retrying a notification that will never pass.
    return { statusCode: 200, body: `rejected: ${reason}` };
  };

  const signed = cfg.passphrase ? `${paramString}&passphrase=${phpUrlencode(cfg.passphrase)}` : paramString;
  const expected = crypto.createHash("md5").update(signed).digest("hex");
  if (!data.signature || data.signature !== expected) return fail("signature");
  if (cfg.merchantId && data.merchant_id !== cfg.merchantId) return fail("merchant");

  const status = String(data.payment_status || "").toUpperCase();
  if (status === "COMPLETE" && Math.abs(Number(data.amount_gross) - Number(PRICE)) > 0.01) return fail("amount");

  if (process.env.PAYFAST_SKIP_VALIDATE !== "1") {
    try {
      const res = await fetch(`https://${cfg.host}/eng/query/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: paramString,
      });
      const text = (await res.text()).trim();
      if (text !== "VALID") return fail(`validate:${text.slice(0, 40)}`);
    } catch (error) {
      console.error("payfast validate unreachable", error);
      return { statusCode: 500, body: "validate unreachable" }; // PayFast will retry
    }
  }

  const id = data.custom_str1 || String(data.m_payment_id || "").split("-")[0];
  const store = members();
  const member = id ? await store.get(id, { type: "json" }) : null;
  if (!member) return fail("member");

  const now = new Date();
  const payment = {
    at: now.toISOString(),
    status,
    pfPaymentId: data.pf_payment_id || "",
    amount: data.amount_gross || "",
  };
  const next = { ...member, updatedAt: now.toISOString(), payments: [payment, ...(member.payments || [])].slice(0, 24) };
  if (data.token) next.payfastToken = data.token;
  if (status === "COMPLETE") {
    const until = Math.max(now.getTime() + PAID_DAYS * 86400000, member.paidUntil ? new Date(member.paidUntil).getTime() : 0);
    next.status = "active";
    next.paidUntil = new Date(until).toISOString();
  } else if (status === "CANCELLED") {
    next.status = "cancelled";
  }
  await store.setJSON(id, next);
  return { statusCode: 200, body: "ok" };
};
