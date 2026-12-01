import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleReact } from './react.js';
import { checkPassword, makeSession, validSession, readCookie, sameOrigin } from './auth.js';
import { cleanSettings, DEFAULTS, youtubeId } from './settings.js';
import { slugify } from './posts.js';

// ---------- Amen API (fake D1) ----------
function db(posts = ['come-unto-me']) {
  const rows = new Map();
  return {
    rows,
    prepare: (sql) => ({
      bind: (slug) => ({
        first: async () => {
          if (sql.startsWith('SELECT slug FROM posts')) return posts.includes(slug) ? { slug } : null;
          if (sql.startsWith('SELECT')) return rows.get(slug) ?? null;
          const col = sql.match(/SET (\w+)/)[1];
          const row = rows.get(slug) ?? { count: 0, thanks: 0 };
          row[col] += 1;
          rows.set(slug, row);
          return { n: row[col] };
        },
      }),
    }),
  };
}
const post = (body) => new Request('https://x/api/react', { method: 'POST', body: JSON.stringify(body) });

test('amen counts up and GET returns totals', async () => {
  const d = db();
  assert.equal((await (await handleReact(post({ slug: 'come-unto-me', type: 'amen' }), d)).json()).count, 1);
  assert.equal((await (await handleReact(post({ slug: 'come-unto-me', type: 'amen' }), d)).json()).count, 2);
  assert.deepEqual(await (await handleReact(new Request('https://x/api/react?slug=come-unto-me'), d)).json(), { amen: 2, thanks: 0 });
});

test('amen rejects bad slugs, unknown types, missing posts, other methods', async () => {
  const d = db();
  assert.equal((await handleReact(post({ slug: '../etc', type: 'amen' }), d)).status, 400);
  assert.equal((await handleReact(post({ slug: 'come-unto-me', type: 'x; DROP TABLE amen' }), d)).status, 400);
  assert.equal((await handleReact(post({ slug: 'nope', type: 'amen' }), d)).status, 404);
  assert.equal((await handleReact(new Request('https://x/api/react', { method: 'DELETE' }), d)).status, 405);
  assert.equal(d.rows.size, 0);
});

// ---------- admin login ----------
test('password check', async () => {
  assert.equal(await checkPassword('secret pass', 'secret pass'), true);
  assert.equal(await checkPassword('secret pas', 'secret pass'), false);
  assert.equal(await checkPassword('', ''), false); // no password set = no login
});

test('sessions: valid, tampered, expired, other password', async () => {
  const now = Date.now();
  const token = await makeSession('pw', now);
  assert.equal(await validSession(token, 'pw', now), true);
  assert.equal(await validSession(token, 'other', now), false);
  const [exp, sig] = token.split('.');
  assert.equal(await validSession(`${Number(exp) + 999}.${sig}`, 'pw', now), false); // extended expiry
  assert.equal(await validSession(token, 'pw', now + 8 * 24 * 3600 * 1000), false); // after a week
  assert.equal(await validSession('garbage', 'pw', now), false);
  assert.equal(await validSession(null, 'pw', now), false);
});

test('cookie and origin helpers', () => {
  const r = new Request('https://miracle7.online/admin/', { method: 'POST', headers: { cookie: 'a=1; jm_admin=abc.def', origin: 'https://miracle7.online' } });
  assert.equal(readCookie(r), 'abc.def');
  assert.equal(sameOrigin(r), true);
  assert.equal(sameOrigin(new Request('https://miracle7.online/admin/', { method: 'POST', headers: { origin: 'https://evil.example' } })), false);
  assert.equal(sameOrigin(new Request('https://miracle7.online/admin/', { method: 'POST' })), false);
});

// ---------- settings ----------
const form = (over) => { const f = new FormData(); for (const [k, v] of Object.entries({ ...DEFAULTS, ...over })) f.set(k, v); return f; };

test('settings validation', () => {
  assert.ok(cleanSettings(form({})).values);
  assert.match(cleanSettings(form({ clicks: '0' })).error, /Clicks/);
  assert.match(cleanSettings(form({ clicks: '2.5' })).error, /Clicks/);
  assert.match(cleanSettings(form({ redirect_url: 'javascript:alert(1)' })).error, /Redirect/);
  assert.match(cleanSettings(form({ whatsapp_link: 'https://evil.example/x' })).error, /WhatsApp link/);
  assert.ok(cleanSettings(form({ whatsapp_link: 'https://whatsapp.com/channel/0029Va' })).values);
  assert.ok(cleanSettings(form({ whatsapp_link: 'https://chat.whatsapp.com/AbCd' })).values);
  assert.match(cleanSettings(form({ button_text: ' ' })).error, /empty/);
  assert.ok(cleanSettings(form({ reset_minutes: '0' })).values); // 0 = never reset
  assert.match(cleanSettings(form({ reset_minutes: '-1' })).error, /Reset/);
  assert.match(cleanSettings(form({ reset_minutes: '1.5' })).error, /Reset/);
});

test('youtube ids and slugs', () => {
  assert.equal(youtubeId('https://youtube.com/shorts/abcdefghijk?feature=share'), 'abcdefghijk');
  assert.equal(youtubeId('https://youtu.be/abcdefghijk'), 'abcdefghijk');
  assert.equal(youtubeId('https://www.youtube.com/watch?v=abcdefghijk&t=3'), 'abcdefghijk');
  assert.equal(youtubeId('https://example.com'), null);
  assert.equal(slugify('John 3:16'), 'john-3-16');
  assert.equal(slugify('Matthew 6:9–13'), 'matthew-6-9-13');
  assert.equal(slugify('!!!'), 'post');
});
