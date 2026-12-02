import { env } from 'cloudflare:workers';

// /llms.txt: a plain summary of the site for AI assistants (https://llmstxt.org). No personal names.
export async function GET({ site }) {
  const { results } = await env.DB.prepare('SELECT slug, title, quote FROM posts ORDER BY created_at DESC').all();
  const url = (path) => new URL(path, site).href;
  const text = `# Jesus Moments

> Sayings of Jesus and prayers from the Gospels, one per page, to read and respond to with "Amen". Published by Miracle Dome Inc.

Jesus Moments (${url('/')}) is a free devotional website. Each page shows one saying of Jesus or a prayer with its Bible reference, an image, and buttons to say Amen or share it on WhatsApp.

- Publisher: Miracle Dome Inc.
- Language: English
- Scripture: New International Version (NIV) and King James Version (KJV) quotations

## Sayings

${results.map((p) => `- [${p.title}](${url(`/moments/${p.slug}/`)}): "${p.quote}"`).join('\n')}

## Optional

- [Sitemap](${url('/sitemap.xml')})
`;
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
