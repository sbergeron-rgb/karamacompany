import { SITE, SILOS, allArticles, urlOf, abs } from '../lib/site';
import { twinPath } from './_markdown';

// Entries point at the Markdown twins (see middleware.js and _markdown.ts). The HTML page of any entry
// is the same address without .md and with a trailing slash.
export async function GET() {
  const articles = await allArticles();
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `Every link below is the Markdown version of a page. Its HTML page is the same address without .md and with a trailing slash. Request any page with "Accept: text/markdown" to get the Markdown version at the HTML address. The full text of every article is in ${abs('/llms-full.txt')}.`,
    '',
  ];
  for (const silo of SILOS) {
    lines.push(`## ${silo.title}`, '', silo.description, '', `- [${silo.all}](${abs(twinPath(`/${silo.key}/`))}): the section index`);
    for (const a of articles.filter((x) => x.data.silo === silo.key)) {
      lines.push(`- [${a.data.title}](${abs(twinPath(urlOf(a)))}): ${a.data.description}`);
    }
    lines.push('');
  }
  lines.push('## About', '', `- [About and editorial standards](${abs(twinPath('/about/'))})`, `- [Home page](${abs(twinPath('/'))})`, '', '## Optional', '', `- [Full text of every article](${abs('/llms-full.txt')}): all articles in one Markdown file`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
