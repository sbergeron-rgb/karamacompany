# karamacompany.com

Home and interiors content site built with Astro, deployed as a static site on Vercel.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local server on http://localhost:4321 |
| `npm run build` | Static build into `dist/` |
| `python scripts/audit.py` | After a build: broken internal links, house style violations, title and description length, unknown photo ids, Markdown twins |
| `node scripts/test-middleware.mjs` | Unit test of `middleware.js` (which requests are rewritten to a Markdown twin) |

## Structure

- `src/content/articles/<silo>/<slug>.md`: one file per article, public URL `/<silo>/<slug>/`
- `src/content.config.ts`: frontmatter schema (the build fails if an article breaks it)
- `src/lib/site.ts`: site constants, the six silos, Unsplash URL helpers
- `src/lib/rehype-unsplash.mjs`: turns Markdown Unsplash images into responsive figures with credits
- `src/pages/`: home, silo hubs, article template, about, privacy, 404, `rss.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, and the Markdown twin endpoints (`index.md.ts`, `[page].md.ts`, `[silo]/[slug].md.ts`, helpers in `_markdown.ts`)
- `middleware.js`: Vercel Routing Middleware that serves the twins to AI agents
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

## Markdown for agents

Every indexable page has a Markdown twin, built from the same sources as the HTML: `/index.md`, `/<silo>.md`, `/<silo>/<slug>.md`, `/about.md`, `/privacy.md`. A twin has a small front matter block (title, description, canonical HTML URL, dates, site), the H1, the short answer, the palette as a table, the article body with absolute internal links, the FAQ, related articles and a last line with the canonical URL. `/llms.txt` lists the twins and `/llms-full.txt` holds every article in one file. Each HTML page carries `<link rel="alternate" type="text/markdown">` pointing at its twin.

`middleware.js` (Vercel Routing Middleware, needs `@vercel/functions`) rewrites a page request to its twin when the `Accept` header asks for `text/markdown`, or when the `User-Agent` is a known AI agent or crawler (GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, Claude-User, Claude-SearchBot, anthropic-ai, PerplexityBot, Perplexity-User, CCBot, Amazonbot, Bytespider, meta-externalagent, meta-externalfetcher, MistralAI-User, DuckAssistBot, cohere-ai, YouBot). Googlebot, Bingbot, Applebot, Yandex, DuckDuckBot, social preview bots and browsers always get the HTML. Assets and files with an extension never run through it. Static files win over a `vercel.json` rewrite, which is why this is middleware and not a `has` rewrite. `vercel.json` sets `Content-Type: text/markdown`, `Vary: Accept, User-Agent` and a `Link: <canonical>; rel="canonical"` header on the twins. The middleware adds `Vary` and `Link` on a rewritten response. The HTML pages carry no `Vary`: the middleware runs before the Vercel cache, which keys on the rewritten path.

`middleware.js` keeps its own list of silos and static pages (`SILOS`, `PAGES`). When you add a silo or a static page, update that list: the audit fails until it matches the build.

Test locally with `node scripts/test-middleware.mjs`. Test after a deploy:

```
curl -sI -H "Accept: text/markdown" https://karamacompany.com/colors/what-colors-go-with-beige/
curl -s  -H "Accept: text/markdown" https://karamacompany.com/colors/what-colors-go-with-beige/ | head -20
curl -sI -A "GPTBot/1.2" https://karamacompany.com/colors/
curl -sI -A "Googlebot/2.1" https://karamacompany.com/colors/
curl -sI https://karamacompany.com/colors/what-colors-go-with-beige.md
```

The first and third return `content-type: text/markdown`, the second prints the twin. The fourth returns `text/html`. The last one returns the twin with a `link: <...>; rel="canonical"` header.
