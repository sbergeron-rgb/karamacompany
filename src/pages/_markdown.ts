// Markdown twins for AI agents. Every indexable HTML page has one, built from the same sources
// as the page itself: /index.md, /<silo>.md, /<silo>/<slug>.md, /about.md, /privacy.md.
// The underscore keeps Astro from treating this file as a route. middleware.js (repo root) serves
// the twins to agents that ask for Markdown or identify themselves as an AI crawler.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { SITE, SILOS, allArticles, siloOf, slugOf, urlOf, abs, type Article, type Silo } from '../lib/site';

export const MARKDOWN_HEADERS = { 'Content-Type': 'text/markdown; charset=utf-8' };

export const markdownResponse = (body: string) => new Response(body.trim() + '\n', { headers: MARKDOWN_HEADERS });

/** Public path of a twin: `/` becomes `/index.md`, `/colors/x/` becomes `/colors/x.md`. */
export const twinPath = (htmlPath: string) => (htmlPath === '/' ? '/index.md' : htmlPath.replace(/\/+$/, '') + '.md');

const day = (d: Date) => d.toISOString().slice(0, 10);
const stamp = (a: Article) => a.data.updatedDate ?? a.data.pubDate;
const newest = (list: Article[]) => day(new Date(Math.max(...list.map((a) => stamp(a).valueOf()))));

// JSON strings are valid YAML double-quoted scalars, so quoting is always safe.
function frontMatter(fields: Record<string, string | undefined>) {
  const lines = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}: ${/^\d{4}-\d{2}-\d{2}$|^https?:\/\/\S+$/.test(v!) ? v : JSON.stringify(v)}`);
  return ['---', ...lines, '---'].join('\n');
}

const listItem = (a: Article) => `- [${a.data.title}](${abs(urlOf(a))}): ${a.data.description}`;
const cell = (s = '') => s.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

/** Internal links become absolute with a trailing slash, so a twin read on its own still resolves. */
function absolutize(href: string, pageUrl: string) {
  if (href.startsWith('#')) return pageUrl + href;
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const u = new URL(href, SITE.url);
  if (!u.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += '/';
  return u.href;
}

function inline(text: string, pageUrl: string) {
  return text
    .replace(/<kbd>(.*?)<\/kbd>/gi, '`$1`')
    .replace(/!\[([^\]]*)\]\(\s*[^)\s]+(?:\s+"([^"]*)")?\s*\)/g, (_, alt: string, title?: string) => {
      const note = [alt.trim().replace(/\.$/, ''), title?.trim().replace(/\.$/, '')].filter(Boolean).join('. ');
      return note ? `*Image: ${note}.*` : '';
    })
    .replace(/\[([^\]]*)\]\(\s*([^)\s]+)((?:\s+"[^"]*")?)\s*\)/g, (_, label: string, href: string, title: string) => `[${label}](${absolutize(href, pageUrl)}${title})`);
}

/** The Markdown source of an article with HTML-only things removed: images become a caption line, links absolute. */
export function cleanBody(markdown: string, pageUrl: string) {
  let fence = '';
  const out = markdown.replace(/\r\n/g, '\n').split('\n').map((line) => {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = '';
      return line;
    }
    if (mark) {
      fence = mark;
      return line;
    }
    // inline code spans are left alone
    return line.split(/(`+[^`]*`+)/).map((part, i) => (i % 2 ? part : inline(part, pageUrl))).join('');
  });
  return out.join('\n').trim();
}

// Same picks as the "More on ..." and "From the rest of the house" blocks of [silo]/[slug].astro.
export function relatedFor(article: Article, articles: Article[]) {
  const sameSilo = articles.filter((a) => a.data.silo === article.data.silo && a.id !== article.id);
  const offset = sameSilo.length ? articles.findIndex((a) => a.id === article.id) : 0;
  const related = [...sameSilo.slice(offset % Math.max(1, sameSilo.length)), ...sameSilo].filter((a, i, all) => all.indexOf(a) === i).slice(0, 3);
  const others = articles.filter((a) => a.data.silo !== article.data.silo);
  const seen = new Set<string>();
  const elsewhere = [...others.slice(offset % Math.max(1, others.length)), ...others]
    .filter((a) => !seen.has(a.data.silo) && seen.add(a.data.silo))
    .slice(0, 3);
  return [...related, ...elsewhere];
}

export function articleTwin(article: Article, articles: Article[]) {
  const { data } = article;
  const url = abs(urlOf(article));
  const parts = [
    frontMatter({
      title: data.title,
      description: data.description,
      canonical: url,
      published: day(data.pubDate),
      updated: day(stamp(article)),
      site: SITE.name,
    }),
    `# ${data.title}`,
    `> **Short answer:** ${data.quick}`,
  ];
  if (data.palette?.length) {
    parts.push(
      '## The palette',
      ['| Color | Hex | Role |', '| --- | --- | --- |', ...data.palette.map((s) => `| ${cell(s.name)} | ${s.hex.toUpperCase()} | ${cell(s.note)} |`)].join('\n'),
    );
  }
  parts.push(cleanBody(article.body ?? '', url));
  if (data.faq.length) {
    parts.push('## FAQ', data.faq.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n'));
  }
  const related = relatedFor(article, articles);
  if (related.length) parts.push('## Related articles', related.map(listItem).join('\n'));
  parts.push(`Canonical HTML page: <${url}>`);
  return parts.join('\n\n') + '\n';
}

export function hubTwin(silo: Silo, articles: Article[]) {
  const url = abs(`/${silo.key}/`);
  const items = articles.filter((a) => a.data.silo === silo.key);
  const others = SILOS.filter((s) => s.key !== silo.key);
  return [
    frontMatter({ title: silo.title, description: silo.description, canonical: url, updated: items.length ? newest(items) : undefined, site: SITE.name }),
    `# ${silo.title}`,
    silo.description,
    '## Guides',
    items.map(listItem).join('\n'),
    '## Other sections',
    others.map((s) => `- [${s.title}](${abs(`/${s.key}/`)}): ${s.description}`).join('\n'),
    `Canonical HTML page: <${url}>`,
  ].join('\n\n') + '\n';
}

export function homeTwin(articles: Article[]) {
  const url = abs('/');
  const parts = [
    frontMatter({ title: `${SITE.name}: Home Ideas, Color Palettes, Plant Care`, description: SITE.description, canonical: url, updated: newest(articles), site: SITE.name }),
    `# ${SITE.tagline}`,
    SITE.description,
  ];
  for (const silo of SILOS) {
    const items = articles.filter((a) => a.data.silo === silo.key);
    parts.push(`## [${silo.title}](${abs(`/${silo.key}/`)})`, silo.blurb, items.map(listItem).join('\n'));
  }
  parts.push('## About', `- [About and editorial standards](${abs('/about/')}): who we are, how we write, how we handle safety, sources and corrections.`, `Canonical HTML page: <${url}>`);
  return parts.join('\n\n') + '\n';
}

// about and privacy are plain .astro pages. They are rendered once and their body is converted, so the
// twin can never drift from the page.
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITIES[e.toLowerCase()] ?? m),
  );
const attr = (tag: string, name: string) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '');

function htmlToMarkdown(html: string, pageUrl: string) {
  const blocks: string[] = [];
  let line = '';
  let heading = 0;
  const lists: { ordered: boolean; n: number }[] = [];
  const hrefs: string[] = [];
  const flush = () => {
    const text = line.replace(/\s+/g, ' ').trim();
    line = '';
    return text;
  };
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/gi)) {
    const [raw, closing, tag = '', , text] = m;
    if (text !== undefined) {
      line += decode(text);
      continue;
    }
    const name = tag.toLowerCase();
    if (/^h[1-6]$/.test(name)) {
      if (closing) {
        blocks.push(`${'#'.repeat(heading)} ${flush()}`);
        heading = 0;
      } else heading = Number(name[1]);
    } else if (name === 'p') {
      if (closing) {
        const text = flush();
        if (text) blocks.push(text);
      }
    } else if (name === 'ul' || name === 'ol') {
      if (closing) lists.pop();
      else {
        lists.push({ ordered: name === 'ol', n: 0 });
        blocks.push('');
      }
    } else if (name === 'li') {
      if (closing) {
        const l = lists[lists.length - 1];
        const text = flush();
        if (text) blocks[blocks.length - 1] += `${blocks[blocks.length - 1] ? '\n' : ''}${l?.ordered ? `${l.n}.` : '-'} ${text}`;
      } else {
        const l = lists[lists.length - 1];
        if (l) l.n += 1;
      }
    } else if (name === 'a') {
      if (closing) line += `](${hrefs.pop() ?? ''})`;
      else {
        hrefs.push(absolutize(attr(raw, 'href'), pageUrl));
        line += '[';
      }
    } else if (name === 'strong' || name === 'b') line += '**';
    else if (name === 'em' || name === 'i') line += '*';
    else if (name === 'code') line += '`';
    else if (name === 'br') line += '\n';
  }
  return blocks.filter(Boolean).join('\n\n');
}

/** Renders a static Astro page and returns its twin: front matter, H1 and the converted body. */
export async function pageTwin(Page: Parameters<InstanceType<typeof AstroContainer>['renderToString']>[0], path: string) {
  const url = abs(path);
  const container = await AstroContainer.create();
  const html = await container.renderToString(Page, { request: new Request(url) });
  const title = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? '');
  const body = html.match(/<div class="page-body"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? '';
  return [frontMatter({ title, description, canonical: url, site: SITE.name }), `# ${title}`, htmlToMarkdown(body, url), `Canonical HTML page: <${url}>`].join('\n\n') + '\n';
}

export { allArticles, SILOS, siloOf, slugOf };
