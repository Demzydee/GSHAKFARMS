// Responsive image helpers for photos in public/images. Each photo is exported at two widths as WebP.
const BASE = import.meta.env.BASE_URL;

/** `name` is the file stem without width, e.g. "farm/peppers-wide". */
export function srcSet(name: string, widths: [number, number]) {
  return {
    src: `${BASE}images/${name}-${widths[1]}.webp`,
    srcSet: widths.map((w) => `${BASE}images/${name}-${w}.webp ${w}w`).join(', '),
  };
}
