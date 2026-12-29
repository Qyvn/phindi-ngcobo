import type { Metadata } from "next";
import Link from "next/link";
import { CrossMark } from "@/components/cross-mark";
import { MagazineReader } from "@/components/magazine-reader";
import { issueAsset, issues, type ArticleBlock } from "@/lib/magazine";
import { basePath } from "@/lib/site";

const latest = issues[0];

export const metadata: Metadata = {
  title: `${latest.title}, Issue ${latest.number}`,
  description: `${latest.title}, the magazine from Phindi Ngcobo. ${latest.tagline} ${latest.summary}`,
  openGraph: {
    title: `${latest.title}, Issue ${latest.number}`,
    description: latest.tagline,
    images: [{ url: issueAsset(latest, "cover.jpg", basePath), width: 1200, height: 1697 }],
  },
};

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p
          className={
            block.emphasis
              ? "font-serif text-2xl leading-9 text-night italic"
              : "text-lg leading-8 text-foreground/85"
          }
        >
          {block.text}
        </p>
      );
    case "h3":
      return <h3 className="pt-4 text-3xl text-night md:text-4xl">{block.text}</h3>;
    case "quote":
      return (
        <blockquote className="border-l-4 border-gold-bright py-1 pl-6 font-serif text-3xl leading-tight text-[#8b1225] md:text-4xl">
          “{block.text}”
        </blockquote>
      );
    case "steps":
      return (
        <ol className="divide-y divide-border border-y border-border">
          {block.items.map((item, index) => (
            <li key={item.title} className="flex gap-5 py-5">
              <span className="font-serif text-4xl leading-none text-[#8b1225]">
                {index + 1}.
              </span>
              <span>
                <span className="block font-serif text-2xl text-night">{item.title}</span>
                <span className="mt-1 block leading-7 text-muted-foreground">{item.text}</span>
              </span>
            </li>
          ))}
        </ol>
      );
    case "signoff":
      return (
        <p className="pt-2 leading-7 text-muted-foreground">
          {block.lines[0]}
          <span className="mt-1 block font-serif text-4xl text-[#8b1225] italic">{block.lines[1]}</span>
          {block.lines.slice(2).map((line) => (
            <span key={line} className="block text-sm">{line}</span>
          ))}
        </p>
      );
    case "note":
      return (
        <aside className="border-l-4 border-[#8b1225] bg-[#dfe7d8] px-6 py-5">
          <p className="font-serif text-2xl text-night">{block.title}</p>
          <p className="mt-2 leading-7 text-muted-foreground">{block.text}</p>
        </aside>
      );
  }
}

export default function MagazinePage() {
  const issue = latest;
  const pdfHref = issueAsset(issue, issue.pdf, basePath);
  const coverSrc = issueAsset(issue, issue.pages[0].image, basePath);
  const readerPages = issue.pages.map((page) => ({
    ...page,
    src: issueAsset(issue, page.image, basePath),
    thumbSrc: issueAsset(issue, page.thumb, basePath),
  }));

  return (
    <>
      {/* Hero */}
      <section className="hero-glow overflow-hidden text-[#f7f1e6]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <p className="ornament text-xs font-semibold tracking-[0.25em] uppercase">
              The Magazine · Issue {issue.number}
            </p>
            <h1 className="mt-6 text-6xl leading-[0.95] text-[#f7f1e6] text-balance md:text-8xl">
              {issue.title}
            </h1>
            <p className="mt-6 font-serif text-2xl text-gold-bright italic md:text-3xl">
              {issue.tagline}
            </p>
            <p className="mt-6 max-w-xl text-lg leading-8 text-gold-soft">{issue.summary}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a
                href="#read"
                className="inline-flex h-12 items-center justify-center bg-gold-bright px-6 text-base font-semibold text-deep hover:bg-gold-bright/90"
              >
                Read Issue {issue.number}
              </a>
              <a
                href={pdfHref}
                download
                className="inline-flex h-12 items-center justify-center border border-gold-bright/60 px-6 text-base text-[#f7f1e6] hover:bg-white/5"
              >
                Download the PDF
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-0 rounded-full bg-[radial-gradient(closest-side,rgba(198,163,90,0.35),transparent)]"
            />
            <a href="#read" className="relative block" aria-label={`Open ${issue.title}, Issue ${issue.number}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverSrc}
                alt={issue.pages[0].alt}
                width={issue.pages[0].width}
                height={issue.pages[0].height}
                fetchPriority="high"
                className="magazine-cover h-auto w-full"
              />
            </a>
            <p className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-[#8b1225] px-4 py-2 text-xs font-semibold tracking-[0.25em] whitespace-nowrap text-[#f7f1e6] uppercase shadow-lg">
              {issue.edition} · Out now
            </p>
          </div>
        </div>
      </section>

      {/* Issue card + contents */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <article className="h-fit border border-border border-t-4 border-t-gold-bright bg-card p-6 md:p-8">
            <div className="flex gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={issueAsset(issue, issue.pages[0].thumb, basePath)}
                alt=""
                width={360}
                height={509}
                loading="lazy"
                className="h-auto w-24 shrink-0 shadow-md md:w-28"
              />
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                  {issue.edition}
                </p>
                <h2 className="mt-2 text-3xl leading-tight text-night">
                  {issue.title}
                  <span className="block text-xl text-muted-foreground">Issue {issue.number}</span>
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {issue.pages.length} pages · PDF and online reader
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <a
                href="#read"
                className="inline-flex h-12 flex-1 items-center justify-center bg-night px-6 text-base text-primary-foreground hover:bg-night/90"
              >
                Read online
              </a>
              <a
                href={pdfHref}
                download
                className="inline-flex h-12 flex-1 items-center justify-center border border-border px-6 text-base text-night hover:bg-muted"
              >
                Download PDF
              </a>
            </div>
          </article>

          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">
              Inside this issue
            </p>
            <h2 className="mt-3 text-4xl text-night md:text-5xl">Contents</h2>
            <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {issue.contents.map((item) => (
                <li key={item.n} className="flex gap-4">
                  <span className="font-serif text-5xl leading-none text-[#8b1225]">{item.n}</span>
                  <span>
                    <span className="block text-sm font-semibold tracking-[0.16em] text-night uppercase">
                      {item.title}
                    </span>
                    <span className="mt-1 block leading-7 text-muted-foreground">{item.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Reader */}
      <section id="read" className="hero-glow scroll-mt-24 py-14 text-[#f7f1e6] md:py-20">
        <div className="mx-auto max-w-6xl px-3 md:px-8">
          <div className="mb-8 px-2 text-center">
            <p className="ornament justify-center text-xs font-semibold tracking-[0.25em] uppercase">
              Read the issue
            </p>
            <h2 className="mt-4 text-4xl text-[#f7f1e6] md:text-5xl">Page by page</h2>
            <p className="mt-3 text-gold-soft">
              Swipe, use the arrows, or tap a page below.
            </p>
          </div>
          <MagazineReader title={`${issue.title}, Issue ${issue.number}`} pages={readerPages} />
          <div className="mt-8 text-center">
            <a
              href={pdfHref}
              download
              className="inline-flex h-12 items-center justify-center bg-gold-bright px-6 text-base font-semibold text-deep hover:bg-gold-bright/90"
            >
              Download Issue {issue.number} (PDF)
            </a>
          </div>
        </div>
      </section>

      {/* Articles as text */}
      <section className="mx-auto max-w-3xl px-5 py-16 md:px-8 md:py-24">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">
          Read the articles
        </p>
        {issue.articles.map((article) => (
          <article key={article.slug} id={article.slug} className="mt-10 scroll-mt-24 border-t border-border pt-10 first:border-t-0 first:pt-0">
            <p className="text-sm font-semibold tracking-[0.16em] text-[#8b1225] uppercase">
              {article.section}
            </p>
            <h2 className="mt-3 text-4xl leading-tight text-night md:text-5xl">{article.title}</h2>
            {article.byline ? (
              <p className="mt-3 text-muted-foreground">By {article.byline}</p>
            ) : null}
            <div className="mt-8 space-y-6">
              {article.blocks.map((block, index) => (
                <Block key={index} block={block} />
              ))}
            </div>
            <p className="mt-8 text-sm">
              <a href={`#page-${article.page}`} className="text-night underline decoration-gold-bright underline-offset-4">
                See it on page {article.page} of the magazine
              </a>
            </p>
          </article>
        ))}

        <div className="mt-12 border border-border bg-card px-6 py-6">
          <p className="font-serif text-2xl text-night">Would it help to talk?</p>
          <p className="mt-2 leading-7 text-muted-foreground">
            Phindi offers faith-centred counselling for individuals, couples and families.
          </p>
          <Link
            href="/counselling"
            className="mt-4 inline-flex text-night underline decoration-gold-bright decoration-2 underline-offset-4"
          >
            About counselling
          </Link>
        </div>
      </section>

      {/* Daily mindfulness quote */}
      {issue.quote ? (
        <section className="bg-secondary">
          <figure className="mx-auto max-w-4xl px-5 py-16 text-center md:px-8 md:py-24">
            <CrossMark className="mx-auto h-10 w-8 text-gold-bright" />
            <blockquote className="mt-6 font-serif text-4xl leading-tight text-night text-balance md:text-5xl">
              “{issue.quote.text}”
            </blockquote>
            <figcaption className="mt-6 text-xs font-semibold tracking-[0.25em] text-gold uppercase">
              {issue.quote.source}
            </figcaption>
          </figure>
        </section>
      ) : null}

      {/* Archive: every issue, newest first */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">Archive</p>
        <h2 className="mt-3 text-4xl text-night">All issues</h2>
        <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {issues.map((item) => (
            <li key={item.slug}>
              <a href={issueAsset(item, item.pdf, basePath)} download className="card-lift group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={issueAsset(item, item.pages[0].thumb, basePath)}
                  alt={`${item.title}, Issue ${item.number} cover`}
                  width={360}
                  height={509}
                  loading="lazy"
                  className="h-auto w-full shadow-md"
                />
                <span className="mt-3 block font-serif text-xl text-night">
                  Issue {item.number}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {item.edition} · PDF
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
