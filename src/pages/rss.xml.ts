import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE, allArticles, urlOf, siloOf } from '../lib/site';

export async function GET(context: APIContext) {
  const articles = await allArticles();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    trailingSlash: true,
    items: articles.map((a) => ({
      title: a.data.title,
      description: a.data.description,
      pubDate: a.data.pubDate,
      link: urlOf(a),
      categories: [siloOf(a.data.silo).name],
    })),
    customData: '<language>en-us</language>',
  });
}
