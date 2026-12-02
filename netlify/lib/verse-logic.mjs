// Pure "verse of the day" selection logic (no Blobs, no clock) so it can be unit-tested.
//
// State shape (Blobs store "verses", key "state"):
//   { verses: Verse[], log: { [YYYY-MM-DD]: verseId } }
// Verse: { id, ref, text, translation, reflection, date ("" or YYYY-MM-DD), shownOn (first served,
//          YYYY-MM-DD or null), lastShown (YYYY-MM-DD or null), createdAt }
// The order of `verses` is the queue order for undated verses.

export const LOG_KEEP = 120;

/** Today's date (YYYY-MM-DD) in South Africa. */
export function sastDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const byCreated = (a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || ""));

/**
 * Pick the verse for `today` and return { verse, state, changed }.
 * Never mutates the input; `state` is a new object when `changed`.
 * Rules:
 *  1. A verse scheduled for today wins.
 *  2. Otherwise the verse already served today (stable all day).
 *  3. Otherwise the next undated verse never shown, in queue order.
 *  4. When those run out, cycle: the verse (undated or with a past date) shown longest ago.
 */
export function pickForDate(input, today) {
  const verses = (input?.verses || []).map((v) => ({ ...v }));
  const log = { ...(input?.log || {}) };
  if (verses.length === 0) return { verse: null, state: { verses, log }, changed: false };

  const find = (id) => verses.find((v) => v.id === id);
  const served = log[today] ? find(log[today]) : null;
  const scheduled = verses.filter((v) => v.date === today).sort(byCreated)[0];

  let pick = null;
  if (scheduled) {
    pick = scheduled;
    // An undated verse that was already used today is given back to the queue.
    if (served && served.id !== scheduled.id && !served.date && served.shownOn === today) {
      served.shownOn = null;
      served.lastShown = null;
    }
  } else if (served && (!served.date || served.date <= today)) {
    pick = served;
  } else {
    pick = verses.find((v) => !v.date && !v.shownOn) || null;
    if (!pick) {
      const pool = verses.filter((v) => !v.date || v.date < today);
      let best = null;
      for (const v of pool) {
        const seen = v.lastShown || v.shownOn || "";
        if (!best || seen < (best.lastShown || best.shownOn || "")) best = v;
      }
      pick = best;
    }
  }
  if (!pick) return { verse: null, state: { verses, log }, changed: false };

  const before = JSON.stringify(input);
  if (!pick.shownOn) pick.shownOn = today;
  pick.lastShown = today;
  log[today] = pick.id;
  // keep the log short
  const days = Object.keys(log).sort();
  for (const d of days.slice(0, Math.max(0, days.length - LOG_KEEP))) delete log[d];
  const state = { verses, log };
  return { verse: pick, state, changed: JSON.stringify(state) !== before };
}

/** Recent verses shown before `today`, newest first. */
export function recent(state, today, count = 7) {
  const verses = state?.verses || [];
  const log = state?.log || {};
  return Object.keys(log)
    .filter((d) => d < today)
    .sort()
    .reverse()
    .map((d) => ({ date: d, verse: verses.find((v) => v.id === log[d]) }))
    .filter((r) => r.verse)
    .slice(0, count);
}

/**
 * Upcoming dates for every verse, by simulating the next `days` days from `today`
 * (assumes the site is visited each day). Returns { [verseId]: YYYY-MM-DD } with the first date each appears.
 */
export function projectSchedule(state, today, days) {
  const out = {};
  let s = state;
  const total = days ?? Math.min(400, (state?.verses?.length || 0) * 2 + 7);
  for (let i = 0; i < total; i++) {
    const d = addDays(today, i);
    const r = pickForDate(s, d);
    if (!r.verse) break;
    if (!out[r.verse.id]) out[r.verse.id] = d;
    s = r.state;
  }
  return out;
}

export function publicVerse(v) {
  if (!v) return null;
  return { ref: v.ref, text: v.text, translation: v.translation || "", reflection: v.reflection || "" };
}
