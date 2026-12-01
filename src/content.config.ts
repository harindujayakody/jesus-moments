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
      // two photos per post: 2:3 for the front-page card, 16:9 for the post page.
      // If only one is given it is used (and cropped) for both.
      cardImage: image().optional(),
      heroImage: image().optional(),
      imageAlt: z.string().optional(),
    }),
});

export const collections = { posts };
