# karamacompany.com

Home and interiors content site built with Astro, deployed as a static site on Vercel.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local server on http://localhost:4321 |
| `npm run build` | Static build into `dist/` |
| `python scripts/audit.py` | After a build: broken internal links, house style violations, title and description length, unknown photo ids |

## Structure

- `src/content/articles/<silo>/<slug>.md`: one file per article, public URL `/<silo>/<slug>/`
- `src/content.config.ts`: frontmatter schema (the build fails if an article breaks it)
- `src/lib/site.ts`: site constants, the six silos, Unsplash URL helpers
- `src/lib/rehype-unsplash.mjs`: turns Markdown Unsplash images into responsive figures with credits
- `src/pages/`: home, silo hubs, article template, about, privacy, 404, `rss.xml`, `robots.txt`, `llms.txt`
- `CONTENT-GUIDE.md`: how to write an article, the style rules and the vetted photo list per silo

## Publishing a new article

Add a Markdown file in the right silo folder following `CONTENT-GUIDE.md`, run the build and the audit, push. The home page, silo hub, sitemap, RSS feed, `llms.txt`, related links and JSON-LD all update on their own.

## Deploying

Every push to `main` goes live on https://karamacompany.com through Vercel. Astro is detected automatically, no adapter is needed for a static site.

`vercel.json` holds the trailing slash rule, the cache and security headers, and the redirects. The Content Security Policy leaves scripts alone on purpose: tags are managed in Consorm, and a list of allowed domains would silently block the next one. Vercel adds the trailing slash before it looks at the redirects, so every `source` must end with a slash.

When an article changes slug, rename the file, update the links that point to it (the audit lists any that break), update the slug list in `CONTENT-GUIDE.md` and add a permanent redirect from the old URL.

The DNS records live at GoDaddy. The apex is the canonical host and `www` redirects to it. The sitemap for Google Search Console is `https://karamacompany.com/sitemap.xml`.

## Statistics and consent

Two separate tags sit at the end of the `<head>` in `src/layouts/Base.astro`:

- Ahrefs Web Analytics, which sets no cookies.
- The Consorm consent banner (site 688361933 on app.consorm.com), delivered by its own Google Tag Manager container, `GTM-573ZFRPS`. Texts, colors and any future tag are edited in Consorm, then published with its Deploy button.

The plan is to move the Ahrefs tag into Consorm. When that happens, remove it from `Base.astro` so visits are not counted twice. The privacy page describes what both tools record: update it with every change.
