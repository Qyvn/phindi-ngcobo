"use client";

import { useState, useSyncExternalStore } from "react";
import { site } from "@/lib/site";
import { verseForDate, type Verse } from "@/lib/verses";

function subscribe() {
  return () => {};
}

export function VerseOfTheDay() {
  const dayKey = useSyncExternalStore(
    subscribe,
    () => new Date().toDateString(),
    () => null,
  );
  const verse: Verse | null = dayKey ? verseForDate(new Date(dayKey)) : null;
  const [status, setStatus] = useState("");

  if (!verse) {
    return <div className="min-h-48" aria-hidden="true" />;
  }

  const pageUrl = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  const message = `"${verse.text}" (${verse.ref}, KJV)\n\nVerse of the day from ${site.name}\n${pageUrl}`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Verse of the day: ${verse!.ref}`, text: message });
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    await copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("Copied. Paste it anywhere to share.");
    } catch {
      setStatus("Could not copy on this device.");
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <div>
      <blockquote>
        <p className="font-serif text-3xl leading-snug text-night italic md:text-4xl">
          “{verse.text}”
        </p>
      </blockquote>
      <p className="mt-4 text-sm font-semibold tracking-wide text-gold uppercase">
        {verse.ref} · KJV
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={share}
          className="inline-flex h-12 items-center justify-center bg-night px-6 text-base text-[#f7f1e6]"
        >
          Share today&apos;s verse
        </button>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center justify-center border border-border bg-background px-6 text-base text-night"
        >
          Send on WhatsApp
        </a>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-12 items-center justify-center border border-border bg-background px-6 text-base text-night"
        >
          Copy
        </button>
      </div>
      <p className="mt-3 min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
