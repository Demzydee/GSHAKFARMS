// Image uploads: every photo is resized into the WebP widths the storefront asks for (see src/utils/img.ts),
// so staff can upload a phone photo and the site still loads fast.
import { randomBytes } from 'node:crypto';
import { readdirSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { db, MEDIA_DIR, now } from './db.ts';
import { MEDIA_WIDTHS } from '../src/content/media.ts';

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export async function saveUpload(file: File) {
  const input = Buffer.from(await file.arrayBuffer());
  const img = sharp(input, { limitInputPixels: 80_000_000 }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error('That file is not an image we can read.');
  const id = randomBytes(8).toString('hex');
  for (const w of MEDIA_WIDTHS) {
    await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(MEDIA_DIR, `${id}-${w}.webp`));
  }
  const name = file.name.replace(/[^\w .()-]/g, '').slice(0, 120) || 'photo';
  db.prepare('INSERT INTO media (id, name, alt, width, height, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, name, '', meta.width, meta.height, input.length, now());
  return { id, ref: `media/${id}` };
}

export function deleteMedia(id: string) {
  if (!/^[a-f0-9]{16}$/.test(id)) return;
  for (const w of MEDIA_WIDTHS) rmSync(join(MEDIA_DIR, `${id}-${w}.webp`), { force: true });
  db.prepare('DELETE FROM media WHERE id = ?').run(id);
}

export function mediaPath(file: string) {
  if (!/^[a-f0-9]{16}-\d{3,4}\.webp$/.test(file)) return;
  const p = join(MEDIA_DIR, file);
  return existsSync(p) ? p : undefined;
}

/** Photos that ship with the site in public/images (farm and stock product photos). */
export function bundledImages(): string[] {
  const root = resolve(import.meta.dirname, '../public/images');
  const out = new Set<string>();
  const walk = (dir: string, prefix: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name), `${prefix}${e.name}/`);
      else if (e.name.endsWith('.webp')) out.add(prefix + e.name.replace(/-\d+\.webp$/, ''));
    }
  };
  walk(root, '');
  return [...out].sort();
}
