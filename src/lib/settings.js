// Site settings editable in /admin. Stored in D1 (table `settings`); these are the defaults.
export const DEFAULTS = {
  button_text: 'Click *Amen* for Good News ✝️❤️', // top (blue) button; *word* shows bold
  bottom_button_text: 'Click *Amen* for Good News ✝️❤️', // red button below the image (also counts as Amen)
  clicks: '2', // Amen clicks; the last one shares to WhatsApp
  redirect_url: 'https://google.com', // where the old tab goes on each click before the last
  reset_seconds: '5', // a visitor's Amen progress on a post is forgotten this long after their last click
  whatsapp_button_text: "God's on WhatsApp",
  whatsapp_link: '', // optional WhatsApp channel/group link for the green button; empty = share the post
  share_message:
    'Say Amen 🙏\n{url}\n*Share this Message to 5 People to get Good News Tomorrow!* ✝️💗\n\n🙏 _"{quote}"_\n_— {reference}_',
  ga_id: '', // Google Analytics Measurement ID, e.g. G-ABC123XYZ
  ads_code: '', // raw HTML placed in the <head> of public pages (e.g. an AdSense script)
  xmas: 'on', // Christmas celebrations in December (header countdown, lights, snow, music): 'on' or 'off'
};

export const LABELS = {
  button_text: ['Top button text (blue)', 'Wrap a word in *stars* to make it bold.'],
  bottom_button_text: ['Bottom button text (red)', 'Below the image, above the WhatsApp button. Works the same as the top button.'],
  clicks: ['Amen clicks', 'The last click opens WhatsApp to share; the ones before open the redirect link.'],
  redirect_url: ['Redirect link', 'Where the old tab goes on each Amen click before the last.'],
  reset_seconds: ['Reset after (seconds)', 'After this long, a visitor starts the same post over. 0 = never.'],
  whatsapp_button_text: ['Green button text', 'The WhatsApp button at the bottom of each post.'],
  whatsapp_link: ['Green button link (optional)', 'A WhatsApp channel or group link. Leave empty to share the post instead.'],
  share_message: ['WhatsApp message', '{url}, {quote} and {reference} are filled in. *bold*, _italic_.'],
  ga_id: ['Google Analytics ID', 'Your Measurement ID, e.g. G-ABC123XYZ. Leave empty to turn it off.'],
  xmas: ['Christmas celebrations', 'Countdown to Christmas, Merry Christmas from the 25th, fairy lights, snow and soft Christmas music. Only shows in December.'],
  ads_code: ['Ads code (header)', 'Pasted as-is into the <head> of every public page, e.g. your AdSense script.'],
};

// how /admin groups the settings; "half" fields sit two to a row on wide screens
export const GROUPS = [
  { title: 'Amen buttons', help: 'The blue button above the image, the red one below it, and the image itself.', keys: ['button_text', 'bottom_button_text', 'clicks', 'reset_seconds', 'redirect_url'], half: ['clicks', 'reset_seconds'] },
  { title: 'WhatsApp', help: 'The share message and the green button.', keys: ['whatsapp_button_text', 'whatsapp_link', 'share_message'], half: [] },
  { title: 'Celebrations', help: 'Seasonal decorations on every public page.', keys: ['xmas'], half: [] },
  { title: 'Analytics & ads', help: 'Added to every public page (never to the admin).', keys: ['ga_id', 'ads_code'], half: [] },
];
export const TEXTAREAS = ['share_message', 'ads_code'];
export const SWITCHES = ['xmas']; // on/off checkboxes
// Settings change rarely, so each worker keeps them for 30 seconds (one less database trip per page).
// The admin reads them fresh; other pages may show a change up to 30 seconds late.
let cached = null;
let cachedAt = 0;
export async function loadSettings(db, { fresh = false } = {}) {
  if (!fresh && cached && Date.now() - cachedAt < 30_000) return cached;
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  cached = { ...DEFAULTS, ...Object.fromEntries(results.map((r) => [r.key, r.value])) };
  cachedAt = Date.now();
  return cached;
}

// Validate admin input; returns { values } or { error }.
export function cleanSettings(form) {
  const values = {};
  for (const key of Object.keys(DEFAULTS)) {
    const v = String(form.get(key) ?? '').replace(/\r\n?/g, '\n').trim(); // forms send textarea newlines as \r\n
    if (v.length > (key === 'ads_code' ? 10000 : 2000)) return { error: `${LABELS[key][0]} is too long.` };
    values[key] = SWITCHES.includes(key) ? (v === 'on' ? 'on' : 'off') : v; // an unticked checkbox sends nothing
  }
  const clicks = Number(values.clicks);
  if (!Number.isInteger(clicks) || clicks < 1 || clicks > 20) return { error: 'Clicks must be a whole number from 1 to 20.' };
  const secs = Number(values.reset_seconds);
  if (!Number.isInteger(secs) || secs < 0 || secs > 604800) return { error: 'Reset time must be a whole number of seconds (0 to 604800).' };
  if (values.ga_id && !/^G-[A-Z0-9]{4,20}$/i.test(values.ga_id)) return { error: 'Google Analytics ID looks like G-ABC123XYZ.' };
  if (!/^https?:\/\//i.test(values.redirect_url)) return { error: 'Redirect link must start with https:// or http://' };
  if (values.whatsapp_link && !/^https:\/\/(chat\.whatsapp\.com|whatsapp\.com|www\.whatsapp\.com|wa\.me)\//i.test(values.whatsapp_link)) return { error: 'Green button link must be a WhatsApp link (whatsapp.com, chat.whatsapp.com or wa.me).' };
  if (!values.whatsapp_button_text) return { error: 'Green button text cannot be empty.' };
  if (!values.button_text || !values.bottom_button_text) return { error: 'Button texts cannot be empty.' };
  return { values };
}

export function youtubeId(url) {
  return String(url).match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? null;
}
