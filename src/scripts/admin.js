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

// image drop zones: click to choose, or drag a file onto them; show a cropped preview
document.querySelectorAll('[data-drop]').forEach((drop) => {
  const input = drop.querySelector('input[type=file]');
  const area = drop.querySelector('.drop-area');
  const preview = drop.querySelector('[data-preview]');
  const show = () => {
    const file = input.files?.[0];
    preview.replaceChildren();
    drop.toggleAttribute('data-filled', Boolean(file));
    if (!file) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.alt = '';
    preview.append(img);
  };
  input.addEventListener('change', show);
  area.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  area.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  area.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('is-over');
    const file = [...(e.dataTransfer?.files ?? [])].find((f) => f.type.startsWith('image/'));
    if (!file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    show();
  });
});

const form = document.getElementById('post-form');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editing = form.dataset.mode === 'update';
  const error = form.querySelector('[data-error]');
  const submit = form.querySelector('[data-submit]');
  error.textContent = '';
  submit.disabled = true;
  submit.textContent = editing ? 'Saving…' : 'Publishing…';
  try {
    const f = form.elements; // not form.title: that's the form's own title attribute
    const card = f.card.files[0];
    const hero = f.hero.files[0];
    const data = new FormData();
    data.set('action', form.dataset.mode);
    if (editing) data.set('slug', form.dataset.slug);
    data.set('title', f.title.value);
    data.set('quote', f.quote.value);
    // when editing, only newly picked images are sent; the others stay as they are
    // each image in two sizes, so phones download the small one (the server stores them as a set)
    if (card) for (const w of [450, 900]) data.set(`card_${w}`, await crop(card, w, w * 1.5, 'image/webp'));
    if (hero) {
      for (const w of [800, 1600]) data.set(`hero_${w}`, await crop(hero, w, (w * 9) / 16, 'image/webp'));
      data.set('og', await crop(hero, 1200, 675, 'image/jpeg')); // share preview (JPEG for WhatsApp)
    }
    const res = await fetch('/admin/', { method: 'POST', body: data });
    const out = await res.json().catch(() => ({ error: 'Saving failed. Are you still signed in?' }));
    if (!res.ok || !out.ok) throw new Error(out.error || 'Saving failed.');
    location.href = `/admin/?view=posts&msg=${editing ? 'updated' : 'created'}`;
  } catch (err) {
    error.textContent = err.message || 'Something went wrong. Try again.';
    submit.disabled = false;
    submit.textContent = submit.dataset.label;
  }
});
document.querySelectorAll('form[data-confirm]').forEach((f) =>
  f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
