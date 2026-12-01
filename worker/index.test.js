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
        bind: (slug) => ({
          first: async () => {
            if (sql.startsWith('SELECT')) return rows.get(slug) ?? null;
            const col = sql.match(/SET (\w+)/)[1];
            const row = rows.get(slug) ?? { count: 0, thanks: 0 };
            row[col] += 1;
            rows.set(slug, row);
            return { n: row[col] };
          },
        }),
      }),
    },
  };
}
const post = (body) => new Request('https://x/api/react', { method: 'POST', body: JSON.stringify(body) });
const get = (slug) => new Request(`https://x/api/react?slug=${slug}`);

test('amen and thanks count separately', async () => {
  const e = env();
  assert.equal((await (await worker.fetch(post({ slug: 'come-unto-me', type: 'amen' }), e)).json()).count, 1);
  assert.equal((await (await worker.fetch(post({ slug: 'come-unto-me', type: 'amen' }), e)).json()).count, 2);
  assert.equal((await (await worker.fetch(post({ slug: 'come-unto-me', type: 'thanks' }), e)).json()).count, 1);
  assert.deepEqual(await (await worker.fetch(get('come-unto-me'), e)).json(), { amen: 2, thanks: 1 });
  assert.deepEqual(await (await worker.fetch(get('love-one-another'), e)).json(), { amen: 0, thanks: 0 });
});

test('rejects bad slugs, unknown types and missing posts', async () => {
  const e = env();
  assert.equal((await worker.fetch(post({ slug: '../etc', type: 'amen' }), e)).status, 400);
  assert.equal((await worker.fetch(post({ slug: 'come-unto-me', type: 'slug; DROP TABLE amen' }), e)).status, 400);
  assert.equal((await worker.fetch(post({ slug: 'nope', type: 'amen' }), e)).status, 404);
  assert.equal((await worker.fetch(get('../x'), e)).status, 400);
  assert.equal(e.rows.size, 0);
});

test('other methods get 405', async () => {
  assert.equal((await worker.fetch(new Request('https://x/api/react', { method: 'DELETE' }), env())).status, 405);
});
