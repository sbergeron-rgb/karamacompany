// Routing Middleware (Vercel): serves the Markdown twin of a page to AI agents.
// A request for a page gets /<path>.md instead of the HTML when
//   (a) its Accept header asks for text/markdown, or
//   (b) its User-Agent is a known AI agent or AI crawler.
// Classic search crawlers, social preview bots and browsers always get the HTML.
// The twins are built by the endpoints in src/pages (index.md.ts, [page].md.ts, [silo]/[slug].md.ts).
import { next, rewrite } from '@vercel/functions';

const SITE = 'https://karamacompany.com';

// Keep in step with SILOS in src/lib/site.ts and with the static pages in src/pages.
// scripts/audit.py fails when they drift apart.
const SILOS = ['colors', 'rooms', 'plants', 'care', 'calm', 'styles'];
const PAGES = ['about', 'privacy'];

const AI_AGENTS =
  /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Amazonbot|Bytespider|meta-externalagent|meta-externalfetcher|MistralAI-User|DuckAssistBot|cohere-ai|YouBot/i;

// Never touched, even if a request also asks for Markdown: the HTML is what these read.
const NEVER = /Googlebot|Google-InspectionTool|GoogleOther|AdsBot-Google|Mediapartners-Google|bingbot|BingPreview|msnbot|Applebot|YandexBot|DuckDuckBot|Baiduspider|Slurp|facebookexternalhit|Facebot|Twitterbot|Slackbot|LinkedInBot|Discordbot|WhatsApp|TelegramBot|Pinterestbot/i;

// Runs on page requests only: no /_astro/, no file with an extension (.md .xml .txt .json .png .ico .js .css ...).
export const config = {
  matcher: ['/((?!_astro/|\\.well-known/|.*\\.[^/]+$).*)'],
};

/** True when the Accept header lists text/markdown with a quality above zero. */
function wantsMarkdown(accept) {
  return String(accept ?? '')
    .split(',')
    .some((range) => {
      const [type, ...params] = range.split(';').map((s) => s.trim());
      if (type.toLowerCase() !== 'text/markdown') return false;
      const q = params.find((p) => /^q=/i.test(p));
      return q ? parseFloat(q.slice(2)) > 0 : true;
    });
}

/** HTML page path -> twin path, or null when the path is not a page that has a twin. */
function twinOf(pathname) {
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?\/?)?$/.test(pathname)) return null;
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return { twin: '/index.md', html: '/' };
  const ok = parts.length === 1 ? SILOS.includes(parts[0]) || PAGES.includes(parts[0]) : SILOS.includes(parts[0]);
  if (!ok) return null;
  return { twin: `/${parts.join('/')}.md`, html: `/${parts.join('/')}/` };
}

export default function middleware(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return next();

  const agent = request.headers.get('user-agent') ?? '';
  if (NEVER.test(agent)) return next();
  if (!wantsMarkdown(request.headers.get('accept')) && !AI_AGENTS.test(agent)) return next();

  const url = new URL(request.url);
  const page = twinOf(url.pathname);
  if (!page) return next();

  return rewrite(new URL(page.twin, url), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept, User-Agent',
      Link: `<${SITE}${page.html}>; rel="canonical"`,
    },
  });
}
