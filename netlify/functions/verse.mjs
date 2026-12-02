import { connectTv, json, verseStore } from "../lib/tv.mjs";
import { pickForDate, publicVerse, recent, sastDate } from "../lib/verse-logic.mjs";

// Public verse of the day, reached at /api/verse/today (see public/_redirects).
// The page asks for /api/verse/today?d=<SAST date> so each day gets its own CDN cache entry.
export const handler = async (event) => {
  connectTv(event);
  const action = (event.path || "").replace(/\/+$/, "").split("/").pop();
  if (action !== "today") return json(404, { error: "Not found" });
  try {
    const today = sastDate();
    const store = verseStore();
    const saved = (await store.get("state", { type: "json" })) || { verses: [], log: {} };
    const { verse, state, changed } = pickForDate(saved, today);
    if (changed) await store.setJSON("state", state);
    const body = {
      date: today,
      verse: publicVerse(verse),
      recent: recent(state, today, 7).map((r) => ({ date: r.date, ...publicVerse(r.verse) })),
    };
    return json(200, body, {
      "Cache-Control": "public, max-age=120",
      "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
      "Netlify-Vary": "query=d",
    });
  } catch (error) {
    console.error("verse error", error);
    return json(500, { error: "Could not load the verse." });
  }
};
