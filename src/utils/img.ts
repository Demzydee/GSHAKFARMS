// Responsive image helpers. A photo reference is either a stem under public/images (e.g. "farm/peppers-wide",
// exported at a few widths as WebP) or an uploaded photo ("media/<id>") served by the backend at MEDIA_WIDTHS.
import { bundledImages } from '../data/imageManifest';
import { MEDIA_WIDTHS, isUpload } from '../content/media';
import { API_URL } from '../api/client';

const BASE = import.meta.env.BASE_URL;

export function imageUrl(name: string, width: number) {
  return isUpload(name) ? `${API_URL}/media/${name.slice(6)}-${width}.webp` : `${BASE}images/${name}-${width}.webp`;
}

/** `widths` is [small, large]: the large one becomes the fallback `src`. Every width that exists goes in `srcSet`. */
export function srcSet(name: string, widths: [number, number]) {
  const available = isUpload(name) ? MEDIA_WIDTHS : bundledImages[name] ?? widths;
  const fallback = available.reduce((best, w) => (Math.abs(w - widths[1]) < Math.abs(best - widths[1]) ? w : best), available[0]);
  return {
    src: imageUrl(name, fallback),
    srcSet: available.map((w) => `${imageUrl(name, w)} ${w}w`).join(', '),
  };
}
