"use client";

import Link from "next/link";
import { VerseShare } from "@/components/verse-share";
import { longDate, useVerseOfDay, verseLabel } from "@/lib/verse-client";

export function VersePage() {
  const data = useVerseOfDay();

  return (
    <>
      <section className="hero-glow text-[#f7f1e6]">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center md:px-8 md:py-24">
          <p className="ornament justify-center text-xs font-semibold tracking-[0.25em] uppercase">
            Verse of the day{data?.date ? ` · ${longDate(data.date)}` : ""}
          </p>
          {data === undefined ? (
            <div className="min-h-64" aria-busy="true" />
          ) : data?.verse ? (
            <>
              <blockquote className="mt-8">
                <p className="font-serif text-4xl leading-snug text-[#f7f1e6] italic text-balance md:text-5xl">
                  “{data.verse.text}”
                </p>
              </blockquote>
              <p className="mt-6 text-sm font-semibold tracking-[0.2em] text-gold-bright uppercase">{verseLabel(data.verse)}</p>
              {data.verse.reflection ? (
                <div className="mx-auto mt-10 max-w-2xl border-t border-gold-bright/40 pt-8">
                  <p className="text-xs font-semibold tracking-[0.25em] text-gold-bright uppercase">A word from Phindi</p>
                  <p className="mt-4 text-lg leading-8 whitespace-pre-line text-gold-soft">{data.verse.reflection}</p>
                </div>
              ) : null}
              <div className="mt-10">
                <VerseShare verse={data.verse} dark />
              </div>
            </>
          ) : (
            <p className="mt-8 font-serif text-3xl text-[#f7f1e6] italic">A new verse is coming soon.</p>
          )}
        </div>
      </section>

      {data?.recent?.length ? (
        <section className="mx-auto max-w-3xl px-5 py-16 md:px-8 md:py-20">
          <p className="ornament text-xs font-semibold tracking-[0.25em] text-gold uppercase">Recent verses</p>
          <h2 className="mt-3 text-4xl text-night">The past week</h2>
          <ol className="mt-8 space-y-4">
            {data.recent.map((r) => (
              <li key={r.date} className="border border-border border-l-4 border-l-gold-bright bg-card px-6 py-5">
                <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                  {longDate(r.date)} · {verseLabel(r)}
                </p>
                <p className="mt-2 font-serif text-xl leading-snug text-night italic">“{r.text}”</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="mx-auto max-w-3xl px-5 pb-16 text-center md:px-8">
        <Link
          href="/counselling/book"
          className="text-sm font-semibold text-night underline decoration-gold-bright decoration-2 underline-offset-4"
        >
          Need someone to pray with you? Book a session
        </Link>
      </section>
    </>
  );
}
