// /admin helpers: crop images in the browser, upload a new post, confirm deletes.

// Center-crop an image file to w×h and encode it.
async function crop(file, w, h, type) {
  const img = await createImageBitmap(file);
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale, sh = h / scale;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
  const blob = await canvas.convertToBlob({ type, quality: 0.82 });
  // Safari can't encode WebP and silently returns PNG: fall back to JPEG
  return blob.type === type ? blob : canvas.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
}

// show a cropped preview as soon as a file is picked
document.querySelectorAll('input[type=file][data-preview]').forEach((input) => {
  input.addEventListener('change', () => {
    const box = document.getElementById(input.dataset.preview);
    const file = input.files?.[0];
    box.replaceChildren();
    if (!file) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.alt = '';
    box.append(img);
  });
});

const form = document.getElementById('new-post');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = form.querySelector('[data-error]');
  const submit = form.querySelector('[data-submit]');
  error.textContent = '';
  submit.disabled = true;
  submit.textContent = 'Publishing…';
  try {
    const f = form.elements; // not form.title: that's the form's own title attribute
    const card = f.card.files[0];
    const hero = f.hero.files[0];
    const data = new FormData();
    data.set('action', 'create');
    data.set('title', f.title.value);
    data.set('quote', f.quote.value);
    data.set('video', f.video.value);
    data.set('card', await crop(card, 900, 1350, 'image/webp'));
    data.set('hero', await crop(hero, 1600, 900, 'image/webp'));
    data.set('og', await crop(hero, 1200, 675, 'image/jpeg')); // share preview (JPEG for WhatsApp)
    const res = await fetch('/admin/', { method: 'POST', body: data });
    const out = await res.json().catch(() => ({ error: 'Upload failed. Are you still signed in?' }));
    if (!res.ok || !out.ok) throw new Error(out.error || 'Upload failed.');
    location.href = '/admin/?msg=created';
  } catch (err) {
    error.textContent = err.message || 'Something went wrong. Try again.';
    submit.disabled = false;
    submit.textContent = 'Publish post';
  }
});

document.querySelectorAll('form[data-confirm]').forEach((f) =>
  f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
