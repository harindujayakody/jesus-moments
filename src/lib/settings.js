// Site settings editable in /admin. Stored in D1 (table `settings`); these are the defaults.
export const DEFAULTS = {
  button_text: 'Click *Amen* for Good News ✝️❤️', // *word* shows bold
  clicks: '3', // Amen clicks before the reward popup
  redirect_url: 'https://google.com', // where the old tab goes on each click
  reset_minutes: '3', // a visitor's Amen progress on a post is forgotten this long after their last click
  popup_title: 'Amen 🙏',
  popup_text: 'Thank you for praying with us. Here is a moment for you.',
  default_video: '', // YouTube link used when a post has none
  share_title: 'Share this video',
  share_text: 'Send it to someone on WhatsApp. Your next moment opens right after.',
  share_button_text: 'Share on WhatsApp',
  share_message:
    'Say Amen 🙏\n{url}\n*Share this Message to 5 People to get Good News Tomorrow!* ✝️💗\n\n🙏 _"{quote}"_\n_— {reference}_',
};

export const LABELS = {
  button_text: ['Amen button text', 'Wrap a word in *stars* to make it bold.'],
  clicks: ['Clicks before the popup', 'Each click also opens the redirect link.'],
  redirect_url: ['Redirect link', 'Where the old tab goes on every Amen click.'],
  reset_minutes: ['Reset after (minutes)', 'After this long, a visitor can Amen the same post again. 0 = never.'],
  popup_title: ['Popup title', ''],
  popup_text: ['Popup text', ''],
  default_video: ['Default video (YouTube link)', 'Used when a post has no video of its own.'],
  share_title: ['Share heading', ''],
  share_text: ['Share text', ''],
  share_button_text: ['Share button text', ''],
  share_message: ['WhatsApp message', '{url}, {quote} and {reference} are filled in. *bold*, _italic_.'],
};

// how /admin groups the settings; "half" fields sit two to a row on wide screens
export const GROUPS = [
  { title: 'Amen button', help: 'The button on every post.', keys: ['button_text', 'clicks', 'reset_minutes', 'redirect_url'], half: ['clicks', 'reset_minutes'] },
  { title: 'Reward popup', help: 'Shown after the last Amen click.', keys: ['popup_title', 'popup_text', 'default_video'], half: [] },
  { title: 'WhatsApp share', help: 'Shown with the video in the popup.', keys: ['share_title', 'share_text', 'share_button_text', 'share_message'], half: [] },
];
export const TEXTAREAS = ['popup_text', 'share_text', 'share_message'];

export async function loadSettings(db) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  return { ...DEFAULTS, ...Object.fromEntries(results.map((r) => [r.key, r.value])) };
}

// Validate admin input; returns { values } or { error }.
export function cleanSettings(form) {
  const values = {};
  for (const key of Object.keys(DEFAULTS)) {
    const v = String(form.get(key) ?? '').trim();
    if (v.length > 2000) return { error: `${LABELS[key][0]} is too long.` };
    values[key] = v;
  }
  const clicks = Number(values.clicks);
  if (!Number.isInteger(clicks) || clicks < 1 || clicks > 20) return { error: 'Clicks must be a whole number from 1 to 20.' };
  const mins = Number(values.reset_minutes);
  if (!Number.isInteger(mins) || mins < 0 || mins > 10080) return { error: 'Reset time must be a whole number of minutes (0 to 10080).' };
  if (!/^https?:\/\//i.test(values.redirect_url)) return { error: 'Redirect link must start with https:// or http://' };
  if (values.default_video && !youtubeId(values.default_video)) return { error: 'Default video must be a YouTube link.' };
  if (!values.button_text) return { error: 'Amen button text cannot be empty.' };
  return { values };
}

export function youtubeId(url) {
  return String(url).match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? null;
}
