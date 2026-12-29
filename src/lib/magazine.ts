/**
 * Faith & Getaways magazine issues.
 *
 * To add a new issue:
 * 1. Put its files in public/magazine/issue-NN/ (page-01.webp … plus
 *    thumb-01.webp …, cover.jpg and the issue PDF). See MAGAZINE.md.
 * 2. Add an entry at the TOP of `issues` below (newest first).
 * The /magazine/ page shows the newest issue in the hero and reader and lists
 * every issue in the archive.
 */

export type MagazinePage = {
  /** File name of the page image inside the issue folder, e.g. "page-01.webp". */
  image: string;
  /** Small preview used in the page strip. */
  thumb: string;
  width: number;
  height: number;
  /** Short description for screen readers. */
  alt: string;
  label: string;
};

export type ArticleBlock =
  | { type: "p"; text: string; emphasis?: boolean }
  | { type: "h3"; text: string }
  | { type: "quote"; text: string }
  | { type: "steps"; items: { title: string; text: string }[] }
  | { type: "note"; title: string; text: string }
  | { type: "signoff"; lines: string[] };

export type MagazineArticle = {
  slug: string;
  section: string;
  title: string;
  byline?: string;
  /** Page number in the reader where this article appears (1-based). */
  page: number;
  blocks: ArticleBlock[];
};

export type MagazineIssue = {
  /** Folder name in public/magazine/, e.g. "issue-01". */
  slug: string;
  number: string;
  title: string;
  edition: string;
  tagline: string;
  /** One or two sentences for the issue card. */
  summary: string;
  coverLines: { kicker: string; title: string; text: string }[];
  pdf: string;
  pdfPages: number;
  pages: MagazinePage[];
  contents: { n: string; title: string; text: string }[];
  articles: MagazineArticle[];
  quote?: { text: string; source: string };
};

const issue01: MagazineIssue = {
  slug: "issue-01",
  number: "01",
  title: "Faith & Getaways",
  edition: "First Issue",
  tagline: "Rooted in faith. Living well. Exploring more.",
  summary:
    "Our first issue opens with a letter from Phindi, then: mental health that doesn't cost a thing, a devotion for busy mornings, getaways on a budget and the TikTok trends everyone is talking about.",
  coverLines: [
    { kicker: "Wellness", title: "Your Wellness", text: "Workout, meals & mental health" },
    { kicker: "Morning devotion", title: "Rooted", text: "The devotion for busy mornings" },
    { kicker: "TikTok trends", title: "Asithemeleze", text: "What's trending now" },
    { kicker: "Rest & leisure", title: "Getaways", text: "Vacation ideas that suit you" },
  ],
  pdf: "faith-and-getaways-issue-01.pdf",
  pdfPages: 7,
  pages: [
    {
      image: "page-01.webp",
      thumb: "thumb-01.webp",
      width: 1200,
      height: 1697,
      label: "Cover",
      alt: "Cover of Faith & Getaways, Issue 01: Phindi Ngcobo in a white jumper, with the cover lines Your Wellness, Rooted, Asithemeleze and Rest & Leisure.",
    },
    {
      image: "page-02.webp",
      thumb: "thumb-02.webp",
      width: 1131,
      height: 1600,
      label: "Editor's letter",
      alt: "Editor's Letter, page 1: Hello, beautiful. From the desk of Phindi Ngcobo, with her photo and the pull quote: The throne is always open. No appointment needed.",
    },
    {
      image: "page-03.webp",
      thumb: "thumb-03.webp",
      width: 1131,
      height: 1600,
      label: "Editor's letter",
      alt: "Editor's Letter, page 2: Getaways, because rest is holy. Signed with love, Phindi Ngcobo, Editor-in-Chief.",
    },
    {
      image: "page-04.webp",
      thumb: "thumb-04.webp",
      width: 1200,
      height: 1553,
      label: "Contents",
      alt: "Contents page: 01 Wellness, 02 Morning Devotion, 03 Getaways on Budget, 04 TikTok Trends.",
    },
    {
      image: "page-05.webp",
      thumb: "thumb-05.webp",
      width: 1200,
      height: 1553,
      label: "Mental health",
      alt: "Article page: Mental Health That Doesn't Cost a Thing, by Phindi Ngcobo.",
    },
    {
      image: "page-06.webp",
      thumb: "thumb-06.webp",
      width: 1200,
      height: 1553,
      label: "Inside out",
      alt: "Article page: The Silent Neglect, and Start From the Inside Out in five steps.",
    },
    {
      image: "page-07.webp",
      thumb: "thumb-07.webp",
      width: 1086,
      height: 1448,
      label: "Mindfulness",
      alt: "Daily Mindfulness: Forgive yourself for not knowing earlier what only time could teach.",
    },
  ],
  contents: [
    { n: "01", title: "Wellness", text: "This month: mental health check-ins that don't cost a thing!" },
    { n: "02", title: "Morning Devotion", text: "Start your day with purpose, prayer, and peace." },
    { n: "03", title: "Getaways on Budget", text: "Smart tips, real hacks, and dreamy destinations that won't break the bank." },
    { n: "04", title: "TikTok Trends", text: "What's trending now: creativity, inspo, and viral moments you need to know." },
  ],
  articles: [
    {
      slug: "editors-letter",
      section: "Editor's Letter",
      title: "Hello, beautiful.",
      byline: "Phindi Ngcobo",
      page: 2,
      blocks: [
        { type: "p", emphasis: true, text: "Welcome to Faith & Getaways." },
        { type: "p", text: "I started this magazine because I got tired of waiting for \u201csomeday\u201d to rest." },
        { type: "p", text: "Tired of thinking peace only comes with plane tickets and big budgets. Tired of carrying things I was never meant to carry alone." },
        { type: "p", text: "So I decided to romanticize my life. One day at a time." },
        { type: "p", text: "To enter into rest, the kind God modeled. Six days of work. One day of delight." },
        { type: "p", text: "In these pages you'll find two things woven together:" },
        { type: "p", text: "Faith. Because when your identity is rooted in being a child of God, you become free. Free to receive help without shame. Free to breathe." },
        { type: "quote", text: "The throne is always open. No appointment needed." },
        { type: "p", text: "Getaways. Because rest is holy." },
        { type: "p", text: "Sometimes that's a book on your balcony. Sometimes it's a football match somewhere. Sometimes it's a peaceful drive from point A to point B with loud or soft music playing." },
        { type: "p", text: "Staycation or vacation\u2026 we're doing it. On budget." },
        { type: "p", text: "This month we're talking about hard things and soft things." },
        { type: "p", text: "We're talking about mental health, child maintenance, and what happens when relationships break. We're talking about parks near you, markets near you, and the sabbatical themes we can build our lives around." },
        { type: "p", text: "My prayer is simple:" },
        { type: "p", emphasis: true, text: "That you close this magazine feeling seen. Feeling loved. Feeling like you can take one small step toward rest this week." },
        { type: "p", text: "Thank you for being here. Let's build this together, issue by issue." },
        { type: "signoff", lines: ["With love,", "Phindi Ngcobo", "Daughter of the Most High.", "Editor-in-Chief, Faith & Getaways"] },
      ],
    },
    {
      slug: "mental-health-that-doesnt-cost-a-thing",
      section: "Wellness",
      title: "Mental Health That Doesn't Cost a Thing",
      byline: "Phindi Ngcobo",
      page: 5,
      blocks: [
        {
          type: "p",
          emphasis: true,
          text: "We don't talk about it enough. From boardrooms to classrooms, from rural homes to city apartments, people everywhere are struggling, and many don't even have the words for it. Rich or poor. Young or old. Male or female. Mental health doesn't discriminate. And caring for it shouldn't be a luxury either.",
        },
        { type: "quote", text: "Mental health doesn't discriminate." },
      ],
    },
    {
      slug: "the-silent-neglect",
      section: "Wellness",
      title: "The Silent Neglect",
      byline: "Phindi Ngcobo",
      page: 6,
      blocks: [
        {
          type: "p",
          text: "There are countless reasons our mental health gets pushed to the bottom of the list. Sometimes it's because no one is listening. Sometimes it's because there's no one to talk to at all. Other times it's life itself: a demanding job, the death of a loved one, the joy and exhaustion of giving birth, the upheaval of moving to a new place.",
        },
        { type: "quote", text: "You don't have to hit rock bottom before you decide your well-being matters." },
        { type: "h3", text: "Start from the inside out" },
        {
          type: "p",
          text: "You don't need a big budget to care for your mind. You just need intention. Here's where to begin:",
        },
        {
          type: "steps",
          items: [
            { title: "Evaluate where you are", text: "Check in with yourself honestly. Name what you feel. Progress starts with awareness." },
            { title: "Build community on purpose", text: "Surround yourself with people who listen, uplift and keep you grounded." },
            { title: "Structure your days", text: "Routines bring stability. Sleep, movement, meals and rest are not luxuries; they heal." },
            { title: "Nurture your relationships", text: "Connection is medicine. Show up for others, and let them show up for you." },
            { title: "Don't ignore professional help", text: "Therapy and counselling are powerful investments in your future self." },
          ],
        },
        {
          type: "note",
          title: "It's okay to start small",
          text: "One deep breath. One honest conversation. One walk around the block. Tiny steps create lasting change.",
        },
        {
          type: "p",
          emphasis: true,
          text: "Mental health doesn't have to cost money. It costs attention. It costs honesty. It costs small, consistent choices. And it starts with remembering whose you are.",
        },
        { type: "p", text: "You are not alone. You are seen. You are loved." },
      ],
    },
  ],
  quote: {
    text: "Forgive yourself for not knowing earlier what only time could teach.",
    source: "Daily Mindfulness",
  },
};

/** Newest issue first. */
export const issues: MagazineIssue[] = [issue01];

export function issueAsset(issue: MagazineIssue, file: string, basePath = "") {
  return `${basePath}/magazine/${issue.slug}/${file}`;
}
