import { getStore } from "@netlify/blobs";

const STATUSES = ["New", "Contacted", "Booked", "Done", "Archived"];

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function netlify(path) {
  const res = await fetch(`https://api.netlify.com/api/v1${path}`, {
    headers: { Authorization: `Bearer ${process.env.NETLIFY_ACCESS_TOKEN}` },
  });
  if (!res.ok) throw new Error(`Netlify API ${res.status} on ${path}`);
  return res.json();
}

export default async (req) => {
  const password = process.env.OPS_PASSWORD;
  const siteId = process.env.SITE_ID;
  if (!password || !process.env.NETLIFY_ACCESS_TOKEN || !siteId) {
    return json(500, { error: "Not configured" });
  }
  if (req.headers.get("x-ops-password") !== password) {
    return json(401, { error: "Wrong password" });
  }

  const store = getStore("crm");

  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.id !== "string") return json(400, { error: "Missing id" });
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
    const forms = await netlify(`/sites/${siteId}/forms`);
    const wanted = forms.filter((f) => f.name === "booking" || f.name === "enquiry");
    const lists = await Promise.all(
      wanted.map(async (form) => {
        const subs = await netlify(`/forms/${form.id}/submissions?per_page=200`);
        return subs.map((s) => ({
          id: s.id,
          kind: form.name,
          createdAt: s.created_at,
          data: s.data ?? {},
        }));
      }),
    );
    const items = lists.flat();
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

export const config = { path: "/api/ops" };
