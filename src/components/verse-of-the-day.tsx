"use client";

import Link from "next/link";
import { VerseShare } from "@/components/verse-share";
import { useVerseOfDay, verseLabel } from "@/lib/verse-client";

/** Home page card. Renders nothing until a verse exists, so the section disappears when there are none. */
export function VerseOfTheDay() {
  const data = useVerseOfDay();
  if (!data?.verse) return null;
  const verse = data.verse;

  return (
    <section id="verse" className="scroll-mt-28 border-b border-border bg-card">
      <div className="mx-auto max-w-3xl px-5 py-16 text-center md:px-8 md:py-20">
        <p className="ornament justify-center text-xs font-semibold tracking-[0.25em] text-gold uppercase">
          Verse of the day
        </p>
        <blockquote className="mt-6">
          <p className="font-serif text-3xl leading-snug text-night italic text-balance md:text-4xl">“{verse.text}”</p>
        </blockquote>
        <p className="mt-4 text-sm font-semibold tracking-wide text-gold uppercase">{verseLabel(verse)}</p>
        {verse.reflection ? (
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 whitespace-pre-line text-muted-foreground">{verse.reflection}</p>
        ) : null}
        <div className="mt-8">
          <VerseShare verse={verse} />
        </div>
        <Link
          href="/verse"
          className="mt-2 inline-block text-sm font-semibold text-night underline decoration-gold-bright decoration-2 underline-offset-4"
        >
          {data.recent.length ? "Recent verses" : "Open the verse page"}
        </Link>
      </div>
    </section>
  );
}
