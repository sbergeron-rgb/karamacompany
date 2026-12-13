import type { APIContext } from 'astro';

export function GET({ site }: APIContext) {
  // No AI crawler is blocked on purpose. Markdown versions of every page are listed in llms.txt.
  const body = [`# AI crawlers and agents are welcome. Markdown versions of every page: ${new URL('llms.txt', site).href}`, 'User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('sitemap.xml', site).href}`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
