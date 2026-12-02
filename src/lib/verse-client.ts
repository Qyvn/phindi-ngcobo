"use client";

import { useEffect, useState } from "react";

export type PublicVerse = { ref: string; text: string; translation: string; reflection: string };
export type VerseOfDay = {
  date: string;
  verse: PublicVerse | null;
  recent: (PublicVerse & { date: string })[];
};

function sastToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Today's verse from /api/verse/today. `undefined` while loading, `null` when there is none or it failed. */
export function useVerseOfDay() {
  const [data, setData] = useState<VerseOfDay | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetch(`/api/verse/today?d=${sastToday()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((body: VerseOfDay | null) => alive && setData(body && body.verse ? body : null))
      .catch(() => alive && setData(null));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

export function verseLabel(v: PublicVerse) {
  return v.translation ? `${v.ref} · ${v.translation}` : v.ref;
}

export function shareMessage(v: PublicVerse, url: string) {
  const ref = v.translation ? `${v.ref}, ${v.translation}` : v.ref;
  return `“${v.text}” (${ref})\n\nVerse of the day from Phindi Ngcobo\n${url}`;
}

export function longDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}
