import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().max(80),
    seoTitle: z.string().max(70).optional(),
    description: z.string().min(80).max(175),
    silo: z.enum(['colors', 'rooms', 'plants', 'care', 'calm', 'styles']),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    hero: z.object({
      id: z.string(),
      alt: z.string(),
      credit: z.string(),
    }),
    quick: z.string(),
    palette: z
      .array(z.object({ name: z.string(), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/), note: z.string().optional() }))
      .optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  }),
});

export const collections = { articles };
