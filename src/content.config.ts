import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    kind: z.enum(['saying', 'prayer']),
    quote: z.string(),
    reference: z.string(),
    date: z.coerce.date(),
  }),
});

export const collections = { posts };
