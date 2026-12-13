// Unit test for middleware.js: node scripts/test-middleware.mjs
// Calls the middleware with Request objects and checks the headers @vercel/functions sets:
// x-middleware-rewrite for a rewrite, x-middleware-next for a pass-through.
import assert from 'node:assert/strict';
import middleware, { config } from '../middleware.js';

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const AGENTS = {
  GPTBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  'ChatGPT-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  'OAI-SearchBot': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot',
  ClaudeBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  'Claude-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
  'Claude-SearchBot': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +Claude-SearchBot@anthropic.com)',
  'anthropic-ai': 'anthropic-ai',
  PerplexityBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
  'Perplexity-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
  CCBot: 'CCBot/2.0 (https://commoncrawl.org/faq/)',
  Amazonbot: 'Mozilla/5.0 AppleWebKit/600.2.5 (KHTML, like Gecko) Version/8.0.2 Safari/600.2.5 (Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot)',
  Bytespider: 'Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)',
  'meta-externalagent': 'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
  'meta-externalfetcher': 'meta-externalfetcher/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
  'MistralAI-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)',
  DuckAssistBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; DuckAssistBot/1.2; +http://duckduckgo.com/duckassistbot.html)',
  'cohere-ai': 'cohere-ai',
  YouBot: 'Mozilla/5.0 (compatible; YouBot/1.0; +https://about.you.com/youbot/)',
};
const NEVER_REWRITTEN = {
  Googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Googlebot smartphone': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  Bingbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36',
  Applebot: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
  YandexBot: 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
  DuckDuckBot: 'DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)',
  facebookexternalhit: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  Twitterbot: 'Twitterbot/1.0',
  Slackbot: 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
  LinkedInBot: 'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
  Discordbot: 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
  WhatsApp: 'WhatsApp/2.23.20.0 A',
  Browser: BROWSER,
};

const SITE = 'https://karamacompany.com';
const call = (path, headers = {}, method = 'GET') => middleware(new Request(SITE + path, { method, headers }));
const rewriteOf = (res) => res.headers.get('x-middleware-rewrite');
const passes = (res) => res.headers.get('x-middleware-next') === '1' && !rewriteOf(res);

let n = 0;
const check = (name, fn) => {
  fn();
  n += 1;
};

// matcher: pages yes, assets and files no. The matcher is `/(<regex>)`, so it is also a valid regex as it stands.
const matcher = new RegExp('^' + config.matcher[0] + '$');
const matches = (p) => matcher.test(p);
for (const p of ['/', '/colors/', '/colors', '/colors/what-colors-go-with-beige/', '/about/']) check(`matcher takes ${p}`, () => assert.ok(matches(p), p));
for (const p of ['/_astro/x.abc.css', '/index.md', '/colors.md', '/colors/x.md', '/llms.txt', '/llms-full.txt', '/sitemap.xml', '/rss.xml', '/robots.txt', '/favicon.ico', '/logo.png', '/favicon.svg', '/site.webmanifest', '/a.js', '/a.css', '/f.woff2', '/404.html', '/search.json', '/.well-known/x']) {
  check(`matcher skips ${p}`, () => assert.ok(!matches(p), p));
}

// 1. agents by User-Agent
for (const [name, ua] of Object.entries(AGENTS)) {
  check(`agent ${name}`, () => {
    assert.equal(rewriteOf(call('/colors/what-colors-go-with-beige/', { 'user-agent': ua })), SITE + '/colors/what-colors-go-with-beige.md', name);
  });
}
// 2. never rewritten
for (const [name, ua] of Object.entries(NEVER_REWRITTEN)) {
  check(`never ${name}`, () => assert.ok(passes(call('/colors/', { 'user-agent': ua })), name));
  check(`never ${name} even with Accept`, () => {
    if (name !== 'Browser') assert.ok(passes(call('/colors/', { 'user-agent': ua, accept: 'text/markdown' })), name);
  });
}
// 3. Accept header
check('Accept text/markdown', () => assert.equal(rewriteOf(call('/colors/', { 'user-agent': BROWSER, accept: 'text/markdown' })), SITE + '/colors.md'));
check('Accept list with markdown', () => assert.equal(rewriteOf(call('/colors/', { accept: 'text/markdown, text/html;q=0.8' })), SITE + '/colors.md'));
check('Accept q=0 is no', () => assert.ok(passes(call('/colors/', { accept: 'text/markdown;q=0, text/html' }))));
check('Accept html only', () => assert.ok(passes(call('/colors/', { accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'user-agent': BROWSER }))));
check('no headers', () => assert.ok(passes(call('/colors/'))));
// 4. path mapping
const md = { accept: 'text/markdown' };
check('home', () => assert.equal(rewriteOf(call('/', md)), SITE + '/index.md'));
check('hub with slash', () => assert.equal(rewriteOf(call('/colors/', md)), SITE + '/colors.md'));
check('hub without slash', () => assert.equal(rewriteOf(call('/colors', md)), SITE + '/colors.md'));
check('article', () => assert.equal(rewriteOf(call('/colors/what-colors-go-with-beige/', md)), SITE + '/colors/what-colors-go-with-beige.md'));
check('article without slash', () => assert.equal(rewriteOf(call('/care/how-to-clean-brass', md)), SITE + '/care/how-to-clean-brass.md'));
check('about', () => assert.equal(rewriteOf(call('/about/', md)), SITE + '/about.md'));
check('privacy', () => assert.equal(rewriteOf(call('/privacy/', md)), SITE + '/privacy.md'));
check('query string dropped', () => assert.equal(rewriteOf(call('/colors/?utm_source=x', md)), SITE + '/colors.md'));
check('HEAD', () => assert.equal(rewriteOf(call('/colors/', md, 'HEAD')), SITE + '/colors.md'));
// 5. things that must pass through
for (const p of ['/_astro/x.css', '/index.md', '/colors.md', '/llms.txt', '/sitemap.xml', '/favicon.ico', '/logo.png', '/404.html', '/nope/', '/nope/x/', '/colors/a/b/', '/Colors/', '//colors/', '/colors//x/']) {
  check(`pass ${p}`, () => assert.ok(passes(call(p, { ...md, 'user-agent': AGENTS.GPTBot })), p));
}
check('POST', () => assert.ok(passes(call('/colors/', md, 'POST'))));
// 6. headers on the rewrite
const res = call('/colors/what-colors-go-with-beige/', md);
check('headers', () => {
  assert.equal(res.headers.get('content-type'), null); // set by the static layer and vercel.json, not here
  assert.equal(res.headers.get('vary'), 'Accept, User-Agent');
  assert.equal(res.headers.get('link'), '<https://karamacompany.com/colors/what-colors-go-with-beige/>; rel="canonical"');
});
check('home canonical', () => assert.equal(call('/', md).headers.get('link'), '<https://karamacompany.com/>; rel="canonical"'));

console.log(`middleware: ${n} checks passed`);
