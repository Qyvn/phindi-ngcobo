import { connectLambda, getStore } from "@netlify/blobs";

const STATUSES = ["New", "Contacted", "Booked", "Done", "Archived"];

function json(status, body) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(body),
  };
}

export const handler = async (event) => {
  connectLambda(event);
  const password = process.env.OPS_PASSWORD;
  if (!password) {
    return json(500, { error: "Not configured" });
  }
  if ((event.headers["x-ops-password"] ?? "") !== password) {
    return json(401, { error: "Wrong password" });
  }

  const store = getStore("crm");

  if (event.httpMethod === "POST") {
    let body = null;
    try { body = JSON.parse(event.body || "null"); } catch { body = null; }
    if (!body || typeof body.id !== "string") return json(400, { error: "Missing id" });
    if (body.action === "delete") {
      await getStore("submissions").delete(body.id);
      await store.delete(body.id);
      return json(200, { ok: true, deleted: body.id });
    }
    const current = (await store.get(body.id, { type: "json" })) ?? {};
    const next = {
      status: STATUSES.includes(body.status) ? body.status : current.status ?? "New",
      notes: typeof body.notes === "string" ? body.notes.slice(0, 4000) : current.notes ?? "",
      followUp: typeof body.followUp === "string" ? body.followUp.slice(0, 10) : current.followUp ?? "",
      updatedAt: new Date().toISOString(),
    };
    await store.setJSON(body.id, next);
    return json(200, { ok: true, record: next });
  }

  try {
    const subs = getStore("submissions");
    const { blobs } = await subs.list();
    const items = (await Promise.all(blobs.map((b) => subs.get(b.key, { type: "json" })))).filter(Boolean);
    const records = await Promise.all(
      items.map(async (item) => ({
        ...item,
        crm: (await store.get(item.id, { type: "json" })) ?? { status: "New", notes: "", followUp: "" },
      })),
    );
    records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return json(200, { items: records, statuses: STATUSES });
  } catch (error) {
    return json(502, { error: String(error.message || error) });
  }
};

