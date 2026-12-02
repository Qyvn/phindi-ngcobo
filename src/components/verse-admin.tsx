"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Verse = {
  id: string;
  ref: string;
  text: string;
  translation: string;
  reflection: string;
  date: string;
  shownOn: string | null;
  lastShown: string | null;
  nextDate: string | null;
};
type Overview = { today: string; todayId: string | null; verses: Verse[] };

const fieldClass = "h-12 bg-card px-3 text-base md:text-base";
const blank = { id: "", ref: "", text: "", translation: "", reflection: "", date: "" };
type Draft = typeof blank;

function day(iso: string | null) {
  if (!iso) return "";
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export function VerseAdmin({ password }: { password: string }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(
    async (body?: unknown) => {
      const res = await fetch("/.netlify/functions/ops-verses", {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", "x-ops-password": password },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save");
      return json as Overview;
    },
    [password],
  );

  const run = useCallback(
    async (body?: unknown) => {
      setBusy(true);
      try {
        setData(await call(body));
        setError("");
        return true;
      } catch (e) {
        setError(String((e as Error).message));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [call],
  );

  useEffect(() => {
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, [run]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editing && (await run({ action: "save", verse: editing }))) setEditing(null);
  }

  async function remove(v: Verse) {
    if (!window.confirm(`Delete ${v.ref}?`)) return;
    await run({ action: "delete", id: v.id });
  }

  // Move within the queue of undated verses (scheduled ones keep their date).
  async function move(v: Verse, dir: -1 | 1) {
    if (!data) return;
    const ids = data.verses.map((x) => x.id);
    const queue = data.verses.filter((x) => !x.date).map((x) => x.id);
    const qi = queue.indexOf(v.id);
    const other = queue[qi + dir];
    if (!other) return;
    const a = ids.indexOf(v.id);
    const b = ids.indexOf(other);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    await run({ action: "reorder", ids });
  }

  if (!data) return <p className="mt-8 text-muted-foreground">{error || "Loading…"}</p>;

  const set = (patch: Partial<Draft>) => setEditing((v) => (v ? { ...v, ...patch } : v));
  const today = data.verses.find((v) => v.id === data.todayId) ?? null;
  const scheduled = data.verses.filter((v) => v.date).sort((a, b) => a.date.localeCompare(b.date));
  const queue = data.verses.filter((v) => !v.date);

  const row = (v: Verse, i: number | null) => {
    const isToday = v.id === data.todayId;
    const past = v.date && v.date < data.today;
    return (
      <article
        key={v.id}
        className={cn("border bg-card px-4 py-4 sm:px-5", isToday ? "border-2 border-gold-bright" : "border-border")}
      >
        <div className="flex items-start gap-3">
          {i !== null ? (
            <div className="flex shrink-0 flex-col gap-1">
              <button
                type="button"
                aria-label={`Move ${v.ref} up`}
                disabled={busy || i === 0}
                onClick={() => void move(v, -1)}
                className="h-10 w-10 border border-border text-lg text-night disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move ${v.ref} down`}
                disabled={busy || i === queue.length - 1}
                onClick={() => void move(v, 1)}
                className="h-10 w-10 border border-border text-lg text-night disabled:opacity-30"
              >
                ↓
              </button>
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-[0.15em] text-gold uppercase">
              {isToday ? <span className="mr-2 bg-gold-bright px-2 py-0.5 text-deep">Today</span> : null}
              {v.date
                ? `${past ? "Was scheduled" : "Scheduled"} ${day(v.date)}`
                : v.nextDate
                  ? isToday
                    ? "From the queue"
                    : `Next: ${day(v.nextDate)}`
                  : "In the queue"}
              {v.translation ? ` · ${v.translation}` : ""}
            </p>
            <p className="mt-1 text-xl text-night">{v.ref}</p>
            <p className="mt-1 line-clamp-2 text-muted-foreground">{v.text}</p>
            {v.lastShown ? <p className="mt-1 text-xs text-muted-foreground">Last shown {day(v.lastShown)}</p> : null}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing({ id: v.id, ref: v.ref, text: v.text, translation: v.translation, reflection: v.reflection, date: v.date });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-10 border border-border px-4 text-sm text-night"
              >
                Edit
              </button>
              <button type="button" disabled={busy} onClick={() => void remove(v)} className="h-10 border border-border px-4 text-sm text-destructive">
                Delete
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          One verse a day on the home page and at /verse/. Scheduled verses show on their date; the rest take turns in queue order.
        </p>
        <Button
          type="button"
          onClick={() => setEditing({ ...blank })}
          className="h-12 w-full bg-night px-5 text-base text-primary-foreground hover:bg-night/90 sm:w-auto"
        >
          Add a verse
        </Button>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}

      {editing ? (
        <form onSubmit={save} className="mt-6 grid gap-4 border border-border border-t-4 border-t-gold-bright bg-card px-4 py-6 sm:px-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="vs-ref">Bible reference</Label>
            <Input id="vs-ref" required placeholder="e.g. John 3:16" value={editing.ref} onChange={(e) => set({ ref: e.target.value })} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vs-tr">Translation (optional)</Label>
            <Input id="vs-tr" placeholder="e.g. NKJV" value={editing.translation} onChange={(e) => set({ translation: e.target.value })} className={fieldClass} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="vs-text">Verse</Label>
            <Textarea id="vs-text" required rows={4} value={editing.text} onChange={(e) => set({ text: e.target.value })} className="bg-card px-3 py-2 text-base md:text-base" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="vs-refl">A short word from you (optional)</Label>
            <Textarea id="vs-refl" rows={3} value={editing.reflection} onChange={(e) => set({ reflection: e.target.value })} className="bg-card px-3 py-2 text-base md:text-base" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vs-date">Show on a specific date (optional)</Label>
            <div className="flex gap-2">
              <Input id="vs-date" type="date" value={editing.date} onChange={(e) => set({ date: e.target.value })} className={fieldClass} />
              {editing.date ? (
                <button type="button" onClick={() => set({ date: "" })} className="h-12 shrink-0 border border-border px-3 text-sm text-night">
                  Clear
                </button>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">Leave empty to add it to the queue.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:col-span-2">
            <Button type="submit" disabled={busy} className="h-12 bg-night px-6 text-base text-primary-foreground hover:bg-night/90">
              {busy ? "Saving…" : "Save verse"}
            </Button>
            <Button type="button" onClick={() => setEditing(null)} className="h-12 border border-border bg-background px-6 text-base text-night hover:bg-accent">
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="mt-8 border border-border border-t-4 border-t-gold-bright bg-card px-5 py-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Today · {day(data.today)}</p>
        {today ? (
          <>
            <p className="mt-2 font-serif text-2xl text-night italic">“{today.text}”</p>
            <p className="mt-1 text-sm font-semibold text-night">{today.ref}</p>
          </>
        ) : (
          <p className="mt-2 text-muted-foreground">No verses yet, so the verse section is hidden on the website. Add one to start.</p>
        )}
      </div>

      {scheduled.length ? (
        <>
          <h2 className="mt-10 text-3xl text-night">Scheduled</h2>
          <div className="mt-4 space-y-3">{scheduled.map((v) => row(v, null))}</div>
        </>
      ) : null}

      <h2 className="mt-10 text-3xl text-night">Queue</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Shown one a day from the top. When all have been shown, they repeat, starting with the one shown longest ago. Use the arrows to change the order.
      </p>
      <div className="mt-4 space-y-3">
        {queue.length === 0 ? (
          <p className="border border-border bg-card px-5 py-6 text-muted-foreground">The queue is empty.</p>
        ) : (
          queue.map((v, i) => row(v, i))
        )}
      </div>
    </div>
  );
}
