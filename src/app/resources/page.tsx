import type { Metadata } from "next";
import { CtaLink } from "@/components/cta-link";
import { PageHeader } from "@/components/page-header";
import { basePath } from "@/lib/site";

export const metadata: Metadata = {
  title: "Steps to Freedom in Christ",
  description:
    "Steps to Freedom in Christ: a guided prayer journey in seven steps. Download the guide.",
};

const pdfHref = `${basePath}/resources/steps-to-freedom-in-christ.pdf`;

const steps = [
  { n: "1", title: "Counterfeit vs. Real" },
  { n: "2", title: "Deception vs. Truth" },
  { n: "3", title: "Bitterness vs. Forgiveness" },
  { n: "4", title: "Rebellion vs. Submission" },
  { n: "5", title: "Pride vs. Humility" },
  { n: "6", title: "Bondage vs. Freedom" },
  { n: "7", title: "Curses vs. Blessings" },
];

export default function ResourcesPage() {
  return (
    <>
      <PageHeader eyebrow="Resources" title="Steps to Freedom in Christ">
        <p>
          “It is for freedom that Christ has set us free. Stand firm, then, and
          do not let yourselves be burdened again by a yoke of slavery.”
          (Galatians 5:1)
        </p>
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <h2 className="text-4xl text-night">A guided prayer journey</h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              The Steps to Freedom in Christ walk you through prayers,
              declarations and Scripture, one area of life at a time. Freedom in
              Christ is not a perfect life. It is a growing, abundant life in
              Christ (John 10:10), knowing God’s truth in the power of the Holy
              Spirit.
            </p>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              You can work through the Steps on your own, but they are best
              taken with a trusted friend, pastor or counsellor who can pray
              with you.
            </p>

            <ol className="mt-10 divide-y divide-border border-y border-border">
              {steps.map((step) => (
                <li key={step.n} className="flex items-baseline gap-6 py-4">
                  <span className="w-16 shrink-0 text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                    Step {step.n}
                  </span>
                  <span className="font-serif text-2xl text-night">{step.title}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 leading-7 text-muted-foreground">
              The guide closes with Maintaining Your Freedom, a daily prayer and
              declaration, a bedtime prayer, and who you are In Christ.
            </p>
          </div>

          <aside className="h-fit border border-border border-t-4 border-t-gold-bright bg-card px-6 py-8 lg:sticky lg:top-32">
            <p className="ornament text-xs font-semibold tracking-[0.25em] text-gold uppercase">
              The guide
            </p>
            <h2 className="mt-4 text-3xl text-night">Steps to Freedom in Christ</h2>
            <p className="mt-3 leading-7 text-muted-foreground">PDF, 32 pages.</p>
            <div className="mt-6 flex flex-col gap-3">
              <a
                href={pdfHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center bg-night px-6 text-base text-primary-foreground hover:bg-night/90"
              >
                Read the guide
              </a>
              <a
                href={pdfHref}
                download
                className="inline-flex h-12 items-center justify-center border border-border bg-background px-6 text-base text-night"
              >
                Download PDF
              </a>
            </div>
            <div className="mt-8 border-t border-border pt-6">
              <p className="leading-7 text-muted-foreground">
                Would you like someone to walk through the Steps with you?
              </p>
              <div className="mt-4">
                <CtaLink href="/counselling/book" tone="gold" className="w-full">
                  Book a session
                </CtaLink>
              </div>
            </div>
            <p className="mt-6 text-xs leading-5 text-muted-foreground">© Gospel Light.</p>
          </aside>
        </div>
      </div>
    </>
  );
}
