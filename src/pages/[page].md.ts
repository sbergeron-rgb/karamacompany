import type { APIContext } from 'astro';
import { SILOS, allArticles } from '../lib/site';
import About from './about.astro';
import Privacy from './privacy.astro';
import { hubTwin, markdownResponse, pageTwin } from './_markdown';

// Markdown twins of the silo hubs (/colors.md), about (/about.md) and privacy (/privacy.md).
export function getStaticPaths() {
  return [...SILOS.map((silo) => ({ params: { page: silo.key }, props: { silo } })), { params: { page: 'about' }, props: {} }, { params: { page: 'privacy' }, props: {} }];
}

export async function GET({ params, props }: APIContext) {
  const { silo } = props as { silo?: (typeof SILOS)[number] };
  if (silo) return markdownResponse(hubTwin(silo, await allArticles()));
  return markdownResponse(await pageTwin(params.page === 'about' ? About : Privacy, `/${params.page}/`));
}
