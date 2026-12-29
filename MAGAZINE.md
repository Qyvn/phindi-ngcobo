# Faith & Getaways magazine (/magazine/)

The page reads every issue from `src/lib/magazine.ts` (newest first). The newest
issue fills the hero, the issue card, the page-by-page reader and the article text;
every issue appears in the archive.

## Add a new issue

1. Make a folder `public/magazine/issue-NN/` with:
   - `page-01.webp`, `page-02.webp`, … one per magazine page, about 1200 px wide
     (`page-01` is the cover);
   - `thumb-01.webp`, … the same pages about 360 px wide;
   - `cover.jpg`, the cover at 1200 px wide (used for link previews);
   - the issue PDF, e.g. `faith-and-getaways-issue-NN.pdf`.
2. Copy the `issue01` object in `src/lib/magazine.ts`, change its slug, number,
   pages (with each image's width and height), contents and articles, and put it
   first in `issues`.
3. Build and check `/magazine/`.

Article text is kept as HTML (the `articles` blocks) so it can be read by screen
readers and search engines; `page` is the reader page it appears on (the
"See it on page N" link jumps there via `#page-N`).

Issue 01 sources: the scanned PDF (cover, contents, two article pages, the
mindfulness quote) plus the two-page Editor's Letter added as pages 2–3. The cover
was redesigned (clean photo of Phindi with the printed text removed, new masthead
and cover lines in deep red #8B1225, cream, sage and gold).
