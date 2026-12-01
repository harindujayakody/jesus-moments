import { defineConfig } from 'astro/config';

// Static pages; the Worker in worker/index.js serves them and handles /api/*.
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
});
