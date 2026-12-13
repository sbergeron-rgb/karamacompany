import type { APIContext } from 'astro';
import { allArticles, slugOf } from '../../lib/site';
import { articleTwin, markdownResponse } from '../_markdown';

// Markdown twin of every article, served at /<silo>/<slug>.md.
export async function getStaticPaths() {
  const articles = await allArticles();
  return articles.map((article) => ({ params: { silo: article.data.silo, slug: slugOf(article) }, props: { article, articles } }));
}

export function GET({ props }: APIContext) {
  const { article, articles } = props as Awaited<ReturnType<typeof getStaticPaths>>[number]['props'];
  return markdownResponse(articleTwin(article, articles));
}
