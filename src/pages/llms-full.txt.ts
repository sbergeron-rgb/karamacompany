import { SITE, allArticles } from '../lib/site';
import { articleTwin } from './_markdown';

// Every article twin in one file, for agents that prefer a single fetch to crawling.
export async function GET() {
  const articles = await allArticles();
  const head = [
    `# ${SITE.name}: full text`,
    '',
    `> ${SITE.description}`,
    '',
    `${articles.length} articles in Markdown. Each one starts with its own front matter block that gives the canonical HTML URL, so cite that URL.`,
    '',
    '',
  ].join('\n');
  return new Response(head + articles.map((a) => articleTwin(a, articles)).join('\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
