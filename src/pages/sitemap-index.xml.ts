import { abs } from '../lib/site';

// Conventional Astro address, kept so it never 404s: a valid sitemap index that points at /sitemap.xml.
export function GET() {
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `  <sitemap><loc>${abs('/sitemap.xml')}</loc></sitemap>\n</sitemapindex>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
