import { defineConfig } from 'astro/config';

// Static pages; the Worker in worker/index.js serves them and handles /api/*.
export default defineConfig({
  site: 'https://miracle7.online', // absolute URLs for share images
  output: 'static',
  trailingSlash: 'always',
});
