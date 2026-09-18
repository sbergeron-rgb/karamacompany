import { SITE, SILOS, allArticles, urlOf, abs } from '../lib/site';

export async function GET() {
  const articles = await allArticles();
  const lines = [`# ${SITE.name}`, '', `> ${SITE.description}`, ''];
  for (const silo of SILOS) {
    lines.push(`## ${silo.title}`, '', silo.description, '');
    for (const a of articles.filter((x) => x.data.silo === silo.key)) {
      lines.push(`- [${a.data.title}](${abs(urlOf(a))}): ${a.data.description}`);
    }
    lines.push('');
  }
  lines.push('## About', '', `- [About and editorial standards](${abs('/about/')})`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
