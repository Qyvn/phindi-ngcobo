import crypto from "node:crypto";
import { bunnyConfigured, isActive, json, loadCatalogue, members, payfastConfig, readJson, tvStore, connectTv } from "../lib/tv.mjs";

// Private TV admin for /ops/ (same OPS_PASSWORD as the client book).
export const handler = async (event) => {
  connectTv(event);
  const password = process.env.OPS_PASSWORD;
  if (!password) return json(500, { error: "Not configured" });
  if ((event.headers["x-ops-password"] ?? "") !== password) return json(401, { error: "Wrong password" });

  try {
    if (event.httpMethod === "GET") return await overview();
    const body = readJson(event) || {};
    switch (body.action) {
      case "saveVideo":
        return await saveVideo(body.video);
      case "createUpload":
        return await createUpload(body.title);
      case "deleteVideo":
        return await deleteVideo(body.id);
      case "setMember":
        return await setMember(body);
      case "deleteMember":
        await members().delete(String(body.id || ""));
        return json(200, { ok: true });
      default:
        return json(400, { error: "Unknown action" });
    }
  } catch (error) {
    console.error("ops-tv", error);
    return json(502, { error: String(error.message || error) });
  }
};

async function overview() {
  const { videos, sample } = await loadCatalogue();
  const store = members();
  const { blobs } = await store.list();
  const list = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
  const rows = list
    .map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      status: m.status,
      active: isActive(m),
      paidUntil: m.paidUntil || null,
      createdAt: m.createdAt,
      hasToken: !!m.payfastToken,
      lastPayment: m.payments?.[0] ?? null,
    }))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return json(200, {
    videos: sample ? [] : videos,
    sample,
    members: rows,
    demo: !bunnyConfigured(),
    payments: payfastConfig().mode,
  });
}

function clean(v) {
  const s = (x, n) => String(x ?? "").trim().slice(0, n);
  const thumb = s(v.thumbnail, 500);
  return {
    id: s(v.id, 40) || crypto.randomUUID().slice(0, 8),
    title: s(v.title, 120),
    series: s(v.series, 80) || "Episodes",
    description: s(v.description, 1000),
    bunnyId: s(v.bunnyId, 80),
    thumbnail: /^https:\/\//.test(thumb) ? thumb : "",
    free: !!v.free,
    featured: !!v.featured,
    order: Number.isFinite(Number(v.order)) ? Number(v.order) : 0,
  };
}

async function saved() {
  const list = await tvStore().get("catalogue", { type: "json" });
  return Array.isArray(list) ? list : [];
}

async function saveVideo(input) {
  if (!input || !String(input.title || "").trim()) return json(400, { error: "A title is needed." });
  const video = clean(input);
  const list = await saved();
  const i = list.findIndex((v) => v.id === video.id);
  if (i >= 0) list[i] = video;
  else list.push(video);
  await tvStore().setJSON("catalogue", list);
  return json(200, { ok: true, video, videos: list });
}

async function deleteVideo(id) {
  const list = (await saved()).filter((v) => v.id !== id);
  await tvStore().setJSON("catalogue", list);
  return json(200, { ok: true, videos: list });
}

async function setMember({ id, status, paidUntil }) {
  const store = members();
  const member = await store.get(String(id || ""), { type: "json" });
  if (!member) return json(404, { error: "Member not found" });
  const next = { ...member, updatedAt: new Date().toISOString() };
  if (["active", "cancelled", "pending"].includes(status)) next.status = status;
  if (typeof paidUntil === "string" && /^\d{4}-\d{2}-\d{2}$/.test(paidUntil)) {
    next.paidUntil = new Date(`${paidUntil}T23:59:59+02:00`).toISOString();
  } else if (status === "active" && !isActive({ ...next, status: "active" })) {
    next.paidUntil = new Date(Date.now() + 35 * 86400000).toISOString();
  }
  await store.setJSON(member.id, next);
  return json(200, { ok: true });
}

// Creates an empty video in Bunny Stream and returns a short-lived signature so the
// browser can upload the file straight to Bunny (TUS). The library API key never leaves the server.
async function createUpload(title) {
  const lib = (process.env.BUNNY_LIBRARY_ID || "").trim();
  const key = (process.env.BUNNY_LIBRARY_API_KEY || "").trim();
  if (!lib || !key) return json(400, { error: "Bunny Stream isn't connected yet." });
  const name = String(title || "").trim().slice(0, 120) || "New video";
  const res = await fetch(`https://video.bunnycdn.com/library/${lib}/videos`, {
    method: "POST",
    headers: { AccessKey: key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ title: name }),
  });
  const created = await res.json().catch(() => ({}));
  if (!res.ok || !created.guid) return json(502, { error: "Bunny could not create the video. Try again." });
  const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
  const signature = crypto.createHash("sha256").update(lib + key + expire + created.guid).digest("hex");
  const cdn = (process.env.BUNNY_CDN_HOST || "").trim();
  return json(200, {
    videoId: created.guid,
    libraryId: lib,
    expire,
    signature,
    thumbnail: cdn ? `https://${cdn}/${created.guid}/thumbnail.jpg` : "",
  });
}
