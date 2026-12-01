import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      kind: z.enum(['saying', 'prayer']),
      quote: z.string(),
      reference: z.string(),
      date: z.coerce.date(),
      // optional photo, e.g. ./images/come-unto-me.jpg; cropped to 2:3 on cards, 16:9 on the post
      image: image().optional(),
      imageAlt: z.string().optional(),
    }),
});

export const collections = { posts };
