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

Import the GitHub repo in Vercel. Astro is detected automatically, no adapter is needed for a static site. `vercel.json` forces trailing slashes and long cache headers on hashed assets. Point `karamacompany.com` at the project, then submit `https://karamacompany.com/sitemap.xml` in Google Search Console.
