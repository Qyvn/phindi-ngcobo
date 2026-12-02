import crypto from "node:crypto";
import { connectTv, json, readJson, verseStore } from "../lib/tv.mjs";
import { pickForDate, projectSchedule, sastDate } from "../lib/verse-logic.mjs";

// Private daily-verse admin for /ops/ (same OPS_PASSWORD as the client book). Blobs store "verses", key "state".
export const handler = async (event) => {
  connectTv(event);
  const password = process.env.OPS_PASSWORD;
  if (!password) return json(500, { error: "Not configured" });
  if ((event.headers["x-ops-password"] ?? "") !== password) return json(401, { error: "Wrong password" });

  try {
    const store = verseStore();
    const state = (await store.get("state", { type: "json" })) || { verses: [], log: {} };
    state.verses = Array.isArray(state.verses) ? state.verses : [];
    state.log = state.log && typeof state.log === "object" ? state.log : {};
    if (event.httpMethod === "GET") return overview(state);

    const body = readJson(event) || {};
    switch (body.action) {
      case "save": {
        const input = body.verse || {};
        if (!String(input.ref || "").trim() || !String(input.text || "").trim())
          return json(400, { error: "A Bible reference and the verse text are needed." });
        const i = state.verses.findIndex((v) => v.id === input.id);
        const prev = i >= 0 ? state.verses[i] : null;
        const next = clean(input, prev);
        if (i >= 0) state.verses[i] = next;
        else state.verses.push(next);
        break;
      }
      case "delete":
        state.verses = state.verses.filter((v) => v.id !== body.id);
        for (const d of Object.keys(state.log)) if (state.log[d] === body.id) delete state.log[d];
        break;
      case "reorder": {
        // body.ids: full list of verse ids in the new order
        const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
        const byId = new Map(state.verses.map((v) => [v.id, v]));
        const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
        const rest = state.verses.filter((v) => !ids.includes(v.id));
        state.verses = [...ordered, ...rest];
        break;
      }
      default:
        return json(400, { error: "Unknown action" });
    }
    await store.setJSON("state", state);
    return overview(state);
  } catch (error) {
    console.error("ops-verses", error);
    return json(502, { error: String(error.message || error) });
  }
};

function clean(v, prev) {
  const s = (x, n) => String(x ?? "").trim().slice(0, n);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s(v.date, 10)) ? s(v.date, 10) : "";
  const out = {
    id: prev?.id || crypto.randomUUID().slice(0, 8),
    ref: s(v.ref, 80),
    text: s(v.text, 2000),
    translation: s(v.translation, 20),
    reflection: s(v.reflection, 1500),
    date,
    shownOn: prev?.shownOn ?? null,
    lastShown: prev?.lastShown ?? null,
    createdAt: prev?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return out;
}

function overview(state) {
  const today = sastDate();
  const todayPick = pickForDate(state, today).verse;
  const upcoming = projectSchedule(state, today);
  return json(200, {
    today,
    todayId: todayPick?.id ?? null,
    verses: state.verses.map((v) => ({ ...v, nextDate: v.date && v.date >= today ? v.date : upcoming[v.id] || null })),
  });
}
