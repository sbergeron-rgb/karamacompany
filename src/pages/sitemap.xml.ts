import { SILOS, allArticles, urlOf, abs } from '../lib/site';

// One flat sitemap at the conventional address, with lastmod taken from the articles.
export async function GET() {
  const articles = await allArticles();
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const newest = (dates: Date[]) => day(new Date(Math.max(...dates.map((d) => d.valueOf()))));
  const stamp = (a: (typeof articles)[number]) => a.data.updatedDate ?? a.data.pubDate;

  const entries: [string, string?][] = [
    ['/', newest(articles.map(stamp))],
    ...SILOS.map((s): [string, string?] => {
      const dates = articles.filter((a) => a.data.silo === s.key).map(stamp);
      return [`/${s.key}/`, dates.length ? newest(dates) : undefined];
    }),
    ...articles.map((a): [string, string?] => [urlOf(a), day(stamp(a))]),
    ['/about/'],
    ['/privacy/'],
  ];

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.map(([path, mod]) => `  <url><loc>${abs(path)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
