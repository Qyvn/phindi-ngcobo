import Image from "next/image";
import Link from "next/link";
import heroPhoto from "@/assets/phindi-yellow-coat.jpg";
import { CtaLink } from "@/components/cta-link";
import { SessionGrid } from "@/components/session-card";
import { VerseOfTheDay } from "@/components/verse-of-the-day";
import { site } from "@/lib/site";

const paths = [
  {
    href: "/resources",
    title: "Steps to Freedom in Christ",
    text: "A guided prayer journey in seven steps. Read it online or download it.",
    action: "Open the guide",
  },
  {
    href: "/counselling",
    title: "Counselling",
    text: "Faith-centred counselling for individuals, couples and families.",
    action: "Book a session",
  },
  {
    href: "/magazine",
    title: "The Magazine",
    text: "The Magazine: coming soon.",
    action: "See the magazine",
  },
  {
    href: "/books",
    title: "Books",
    text: "Books: coming soon.",
    action: "See the books",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="hero-glow text-[#f7f1e6]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <p className="ornament text-xs font-semibold tracking-[0.25em] uppercase">
              Faith-centred counselling
            </p>
            <h1 className="mt-6 text-6xl leading-[0.98] text-[#f7f1e6] text-balance md:text-8xl">
              {site.name}
            </h1>
            <p className="mt-6 font-serif text-2xl text-gold-bright italic">
              {site.bio}{" "}
              <span aria-hidden="true" className="not-italic">{site.flags}</span>
              <span className="sr-only">{site.flagsLabel}</span>
            </p>
            <p className="mt-6 max-w-xl text-lg leading-8 text-gold-soft">
              {site.welcome} Faith-centred counselling for individuals, couples
              and families.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <CtaLink href="/counselling/book" tone="gold">
                Book a session
              </CtaLink>
              <CtaLink
                href={site.tiktokUrl}
                tone="outline"
                external
                className="border-gold-bright/60 bg-transparent text-[#f7f1e6] hover:bg-white/10 hover:text-[#f7f1e6]"
              >
                Visit TikTok
              </CtaLink>
            </div>
          </div>

          <figure className="relative mx-auto w-full max-w-md">
            <div
              aria-hidden="true"
              className="absolute -top-4 -right-4 bottom-4 left-4 border border-gold-bright/70"
            />
            <Image
              src={heroPhoto}
              alt="Phindi Ngcobo in a yellow coat and white blouse"
              priority
              placeholder="blur"
              sizes="(min-width: 1024px) 28rem, 90vw"
              className="relative aspect-[4/5] w-full object-cover object-top shadow-2xl"
            />
            <figcaption className="relative -mt-12 ml-6 mr-10 bg-card px-6 py-5 text-night shadow-xl">
              <p className="font-serif text-xl leading-snug">
                “You are welcome here, to be heard, prayed with and guided.”
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="verse" className="scroll-mt-28 border-b border-border bg-card">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center md:px-8 md:py-24">
          <p className="ornament justify-center text-xs font-semibold tracking-[0.25em] text-gold uppercase">
            Verse of the day
          </p>
          <div className="mt-6">
            <VerseOfTheDay />
          </div>
        </div>
      </section>

      <section id="sessions" className="scroll-mt-28 border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <div className="max-w-2xl">
            <p className="ornament text-xs font-semibold tracking-[0.25em] text-gold uppercase">
              Sessions
            </p>
            <h2 className="mt-3 text-4xl leading-tight text-night md:text-5xl">
              Book a session
            </h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              Faith-centred counselling for individuals, couples and families.
            </p>
          </div>
          <div className="mt-10">
            <SessionGrid />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <div className="max-w-2xl">
          <p className="ornament text-xs font-semibold tracking-[0.25em] text-gold uppercase">
            Also here
          </p>
          <h2 className="mt-3 text-4xl leading-tight text-night md:text-5xl">
            Resources, magazine and books
          </h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {paths.map((path) => (
            <article
              key={path.href}
              className="card-lift flex flex-col border border-border border-t-4 border-t-gold-bright bg-card px-6 py-7"
            >
              <h3 className="text-3xl text-night">{path.title}</h3>
              <p className="mt-4 flex-1 leading-7 text-muted-foreground">{path.text}</p>
              <Link
                href={path.href}
                className="mt-6 text-sm font-semibold text-night underline decoration-gold-bright decoration-2 underline-offset-4"
              >
                {path.action}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="hero-glow text-[#f7f1e6]">
        <div className="mx-auto max-w-3xl px-5 py-20 text-center md:px-8 md:py-28">
          <p className="ornament justify-center text-xs font-semibold tracking-[0.25em] uppercase">
            Come as you are
          </p>
          <h2 className="mt-5 text-5xl text-[#f7f1e6] md:text-6xl">You are welcome</h2>
          <p className="mt-5 text-lg leading-8 text-gold-soft">{site.welcome}</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href="/counselling/book" tone="gold">
              Book a session
            </CtaLink>
            <CtaLink
              href="/about"
              tone="outline"
              className="border-gold-bright/60 bg-transparent text-[#f7f1e6] hover:bg-white/10 hover:text-[#f7f1e6]"
            >
              About Phindi
            </CtaLink>
          </div>
        </div>
      </section>
    </>
  );
}
