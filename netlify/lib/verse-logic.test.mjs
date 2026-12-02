// Run: node --test netlify/lib/verse-logic.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { addDays, pickForDate, projectSchedule, recent, sastDate } from "./verse-logic.mjs";

const v = (id, extra = {}) => ({ id, ref: id, text: `text ${id}`, date: "", shownOn: null, lastShown: null, createdAt: `2026-01-01T00:00:0${id.length}Z`, ...extra });

function run(state, start, n) {
  const seq = [];
  let s = state;
  for (let i = 0; i < n; i++) {
    const r = pickForDate(s, addDays(start, i));
    seq.push(r.verse?.id ?? null);
    s = r.state;
  }
  return { seq, state: s };
}

test("SAST date rolls over at midnight Johannesburg time", () => {
  assert.equal(sastDate(new Date("2026-12-02T21:59:00Z")), "2026-12-02");
  assert.equal(sastDate(new Date("2026-12-02T22:00:00Z")), "2026-12-03");
});

test("no verses -> null", () => {
  assert.equal(pickForDate({ verses: [], log: {} }, "2026-12-02").verse, null);
  assert.equal(pickForDate(null, "2026-12-02").verse, null);
});

test("queue advances one per day, in order, then cycles from oldest shown", () => {
  const { seq } = run({ verses: [v("a"), v("b"), v("c")], log: {} }, "2026-12-01", 7);
  assert.deepEqual(seq, ["a", "b", "c", "a", "b", "c", "a"]);
});

test("same day is stable and records shownOn once", () => {
  const r1 = pickForDate({ verses: [v("a"), v("b")], log: {} }, "2026-12-01");
  const r2 = pickForDate(r1.state, "2026-12-01");
  assert.equal(r2.verse.id, "a");
  assert.equal(r2.changed, false);
  assert.equal(r2.state.verses[0].shownOn, "2026-12-01");
  assert.equal(r2.state.verses[1].shownOn, null);
});

test("scheduled verse overrides on its date only, and doesn't consume the queue", () => {
  const verses = [v("a"), v("b"), v("x", { date: "2026-12-02" })];
  const { seq } = run({ verses, log: {} }, "2026-12-01", 5);
  // Dec 1 a, Dec 2 x (scheduled), Dec 3 b, then cycle: x (past-dated, shown longest ago) ... oldest-first
  assert.equal(seq[0], "a");
  assert.equal(seq[1], "x");
  assert.equal(seq[2], "b");
  assert.deepEqual(seq.slice(3), ["a", "x"]);
});

test("future scheduled verse is not used in the cycle before its date", () => {
  const verses = [v("a"), v("x", { date: "2026-12-10" })];
  const { seq } = run({ verses, log: {} }, "2026-12-01", 10);
  assert.deepEqual(seq, ["a", "a", "a", "a", "a", "a", "a", "a", "a", "x"]);
});

test("scheduling a verse for today after the queue served gives the undated one back", () => {
  const r1 = pickForDate({ verses: [v("a"), v("b")], log: {} }, "2026-12-01");
  const st = { ...r1.state, verses: [...r1.state.verses, v("x", { date: "2026-12-01" })] };
  const r2 = pickForDate(st, "2026-12-01");
  assert.equal(r2.verse.id, "x");
  assert.equal(r2.state.verses.find((q) => q.id === "a").shownOn, null);
  assert.equal(pickForDate(r2.state, "2026-12-02").verse.id, "a");
});

test("reordering the queue changes what comes next, served history is kept", () => {
  let s = pickForDate({ verses: [v("a"), v("b"), v("c")], log: {} }, "2026-12-01").state;
  s = { ...s, verses: [s.verses[0], s.verses[2], s.verses[1]] };
  assert.equal(pickForDate(s, "2026-12-02").verse.id, "c");
});

test("recent lists past days newest first, excluding today", () => {
  const { state } = run({ verses: [v("a"), v("b"), v("c")], log: {} }, "2026-12-01", 3);
  assert.deepEqual(recent(state, "2026-12-03").map((r) => [r.date, r.verse.id]), [["2026-12-02", "b"], ["2026-12-01", "a"]]);
});

test("projection gives each verse its upcoming date", () => {
  const verses = [v("a"), v("b"), v("x", { date: "2026-12-05" })];
  assert.deepEqual(projectSchedule({ verses, log: {} }, "2026-12-01"), { a: "2026-12-01", b: "2026-12-02", x: "2026-12-05" });
});
