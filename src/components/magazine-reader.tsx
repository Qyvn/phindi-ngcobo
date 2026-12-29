"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MagazinePage } from "@/lib/magazine";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  pages: (MagazinePage & { src: string; thumbSrc: string })[];
};

/**
 * Page-by-page reader: swipe on phones, arrows / keyboard on desktop.
 * Uses native scroll-snap so it stays smooth and works without JavaScript.
 */
export function MagazineReader({ title, pages }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const goTo = useCallback((index: number) => {
    const el = track.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(pages.length - 1, index));
    const slide = el.children[clamped] as HTMLElement | undefined;
    if (slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }, [pages.length]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            const index = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(index)) setCurrent(index);
          }
        }
      },
      { root: el, threshold: [0.6] },
    );
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, []);

  function onKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(current + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(current - 1);
    }
  }

  // Jump to a page when the URL hash is #page-N (used by "Read on page N" links).
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/^#page-(\d+)$/);
      if (match) goTo(Number(match[1]) - 1);
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [goTo]);

  return (
    <div
      className="magazine-reader"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${title}: page by page`}
      tabIndex={0}
      onKeyDown={onKey}
    >
      <div className="relative">
        <div
          ref={track}
          className="magazine-track flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {pages.map((page, index) => (
            <figure
              key={page.image}
              id={`page-${index + 1}`}
              data-index={index}
              className="magazine-slide flex w-full shrink-0 snap-center flex-col items-center px-2 py-2 sm:px-10"
              aria-roledescription="slide"
              aria-label={`Page ${index + 1} of ${pages.length}: ${page.label}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.src}
                alt={page.alt}
                width={page.width}
                height={page.height}
                loading={index < 2 ? "eager" : "lazy"}
                decoding="async"
                className={cn(
                  "magazine-page h-auto max-h-[78vh] w-auto max-w-full bg-white",
                  current === index && "is-current",
                )}
              />
              <figcaption className="mt-3 text-xs font-semibold tracking-[0.2em] text-gold-soft uppercase">
                {index + 1} / {pages.length} · {page.label}
              </figcaption>
            </figure>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(current - 1)}
          disabled={current === 0}
          className="magazine-arrow left-0 sm:left-2"
          aria-label="Previous page"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => goTo(current + 1)}
          disabled={current === pages.length - 1}
          className="magazine-arrow right-0 sm:right-2"
          aria-label="Next page"
        >
          ›
        </button>
      </div>

      <ol className="mt-6 flex justify-center gap-2 overflow-x-auto px-2 pb-2 sm:gap-3">
        {pages.map((page, index) => (
          <li key={page.thumb} className="shrink-0">
            <button
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Go to page ${index + 1}: ${page.label}`}
              aria-current={current === index ? "page" : undefined}
              className={cn(
                "block border-2 transition",
                current === index
                  ? "border-gold-bright"
                  : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.thumbSrc}
                alt=""
                width={72}
                height={Math.round((72 * page.height) / page.width)}
                loading="lazy"
                className="block h-auto w-12 sm:w-16"
              />
            </button>
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">
        Page {current + 1} of {pages.length}
      </p>
    </div>
  );
}
