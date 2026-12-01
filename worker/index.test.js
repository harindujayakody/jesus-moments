import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

// Minimal fakes for the D1 and ASSETS bindings.
function env(existing = ['come-unto-me']) {
  const rows = new Map();
  return {
    rows,
    ASSETS: { fetch: async (u) => new Response('', { status: existing.some((s) => String(u).includes(`/moments/${s}/`)) ? 200 : 404 }) },
    DB: {
      prepare: (sql) => ({
        all: async () => ({ results: [...rows].map(([slug, count]) => ({ slug, count })) }),
        bind: (slug) => ({
          first: async () => { rows.set(slug, (rows.get(slug) || 0) + 1); return { count: rows.get(slug) }; },
        }),
      }),
    },
  };
}
const post = (slug) => new Request('https://x/api/amen', { method: 'POST', body: JSON.stringify({ slug }) });

test('POST counts up and GET returns the totals', async () => {
  const e = env();
  assert.equal((await (await worker.fetch(post('come-unto-me'), e)).json()).count, 1);
  assert.equal((await (await worker.fetch(post('come-unto-me'), e)).json()).count, 2);
  assert.deepEqual(await (await worker.fetch(new Request('https://x/api/amen'), e)).json(), { 'come-unto-me': 2 });
});

test('rejects bad slugs and posts that do not exist', async () => {
  const e = env();
  assert.equal((await worker.fetch(post('../etc'), e)).status, 400);
  assert.equal((await worker.fetch(post('nope'), e)).status, 404);
  assert.equal(e.rows.size, 0);
});

test('other methods get 405', async () => {
  assert.equal((await worker.fetch(new Request('https://x/api/amen', { method: 'DELETE' }), env())).status, 405);
});
