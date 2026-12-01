import { connectLambda, getStore } from "@netlify/blobs";

// Netlify runs this automatically for every verified form submission.
export const handler = async (event) => {
  connectLambda(event);
  const { payload } = JSON.parse(event.body || "{}");
  if (!payload || !["booking", "enquiry"].includes(payload.form_name)) return { statusCode: 200, body: "ignored" };
  const data = { ...(payload.data ?? {}) };
  for (const k of ["ip", "user_agent", "referrer", "bot-field"]) delete data[k];
  await getStore("submissions").setJSON(payload.id, {
    id: payload.id,
    kind: payload.form_name,
    createdAt: payload.created_at ?? new Date().toISOString(),
    data,
  });
  return { statusCode: 200, body: "ok" };
};
