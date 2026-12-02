// Post images in R2 (served by /media/...).
// A key without an extension is a set of sized variants: <key>-<width>.webp, plus <key>-<width>.avif when the key
// contains '-av-' (bulk imports are encoded to AVIF; browser uploads can only make WebP).
// A key with an extension (uploads from before) is a single file.
export const SIZES = { card: [450, 900], hero: [800, 1600] };

export function imageSet(key, kind) {
  if (!key) return null;
  if (/\.(webp|jpg)$/.test(key)) return { src: `/media/${key}`, sources: [] };
  const widths = SIZES[kind];
  const srcset = (ext) => widths.map((w) => `/media/${key}-${w}.${ext} ${w}w`).join(', ');
  return {
    src: `/media/${key}-${widths[0]}.webp`,
    sources: [
      ...(key.includes('-av-') ? [{ type: 'image/avif', srcset: srcset('avif') }] : []),
      { type: 'image/webp', srcset: srcset('webp') },
    ],
  };
}

// every R2 object that belongs to a stored key (all its sizes and formats). Only images in the post's own folder
// are deleted: shared library images (posts/library/...) can be used by several posts.
export async function deleteImage(bucket, key, slug) {
  if (!key || !key.startsWith(`posts/${slug}/`)) return;
  if (/\.(webp|jpg)$/.test(key)) return bucket.delete(key);
  const { objects } = await bucket.list({ prefix: `${key}-` });
  if (objects.length) await bucket.delete(objects.map((o) => o.key));
}
