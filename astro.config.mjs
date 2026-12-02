import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Pages are rendered on request from D1 (posts, settings), so /admin changes show up immediately.
export default defineConfig({
  site: 'https://miracle7.online', // absolute URLs for share images
  output: 'server',
  // images are resized in the browser by /admin before upload, so no runtime image service is needed
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false, // no Astro sessions (admin login uses its own signed cookie), so no KV namespace
  // 'ignore': a redirect to add the slash would turn the Amen POST into a GET
  trailingSlash: 'ignore',
  // CSS goes inside each page instead of a separate file, so nothing blocks the first paint
  build: { inlineStylesheets: 'always' },
});
