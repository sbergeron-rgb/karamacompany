// @ts-check
import { defineConfig } from 'astro/config';
import rehypeUnsplash from './src/lib/rehype-unsplash.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://karamacompany.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
    rehypePlugins: [rehypeUnsplash],
  },
});
