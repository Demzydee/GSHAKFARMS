// Builds the wide home-page banner photos from the site's own product photos (public/images/products).
// Each banner is a strip of real photos side by side. Re-run after changing the lists:  node scripts/make-banners.mjs
import sharp from 'sharp';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../public/images');
const banners = {
  'banners/farm-inputs-wide': ['pepper-seedlings-tray', 'drip-irrigation-kit-small', 'npk-15-15-15-fertilizer', 'layer-mash-feed', 'knapsack-sprayer-16-l'],
  'banners/fresh-produce-wide': ['red-bell-pepper-tatashe', 'fresh-tomatoes', 'ugwu-fluted-pumpkin-leaves', 'local-rice-parboiled', 'farm-eggs'],
  'banners/groceries-wide': ['golden-penny-spaghetti', 'kings-vegetable-oil', 'blue-band-spread-for-bread', 'milo-chocolate-malt-drink', 'maggi-star-seasoning-cubes'],
  'banners/hampers-wide': ['christmas-celebration-hamper', 'classic-gift-hamper', 'breakfast-hamper', 'fresh-fruit-hamper', 'pantry-essentials-box'],
  'banners/household-wide': ['rose-plus-toilet-tissue', 'close-up-toothpaste', 'liquid-laundry-detergent', 'morning-fresh-dishwashing-liquid', 'glass-storage-jars-set-of-6'],
  'banners/bulk-wide': ['local-rice-parboiled', 'brown-beans', 'cassava-fresh', 'yam-tubers', 'broiler-starter-feed'],
};
const W = 1600, H = 700, GAP = 6;
for (const [name, photos] of Object.entries(banners)) {
  const n = photos.length, tileW = Math.floor((W - GAP * (n - 1)) / n);
  const tiles = await Promise.all(photos.map((p) =>
    sharp(`${dir}/products/${p}-800.webp`).resize(tileW, H, { fit: 'cover', position: 'centre' }).toBuffer()));
  const base = sharp({ create: { width: W, height: H, channels: 3, background: '#3d0c0e' } })
    .composite(tiles.map((input, i) => ({ input, left: i * (tileW + GAP), top: 0 })));
  const full = await base.webp({ quality: 80 }).toBuffer();
  await sharp(full).toFile(`${dir}/${name}-1600.webp`);
  await sharp(full).resize(800).webp({ quality: 78 }).toFile(`${dir}/${name}-800.webp`);
  console.log(name);
}
