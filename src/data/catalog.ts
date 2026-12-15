// Mock catalog used until the backend is connected.
// All copy here is placeholder text written for Goldenshak Farms.
import type { Category, Product, Review, Variant } from '../types';
import type { IconName } from '../ui/icons';

export const categories: Category[] = [
  // Two top-level groups, each with its own subcategories (parentId).
  { id: 'fresh-produce', name: 'Fresh Farm Produce', blurb: 'grains, peppers, vegetables, fruits…', icon: 'greens', tint: 'green' },
  { id: 'grains-tubers', name: 'Grains & Tubers', blurb: 'rice, maize, beans, yam…', icon: 'wheat', tint: 'orange', parentId: 'fresh-produce' },
  { id: 'peppers', name: 'Peppers', blurb: 'bell peppers, tatashe, scotch bonnet…', icon: 'flame', tint: 'coral', parentId: 'fresh-produce' },
  { id: 'vegetables', name: 'Vegetables', blurb: 'ugwu, okra, tomatoes, onions…', icon: 'greens', tint: 'green', parentId: 'fresh-produce' },
  { id: 'fruits', name: 'Fruits', blurb: 'pineapple, pawpaw, oranges…', icon: 'citrus', tint: 'teal', parentId: 'fresh-produce' },
  { id: 'poultry-eggs', name: 'Poultry & Eggs', blurb: 'crates of eggs, broilers…', icon: 'egg', tint: 'coral', parentId: 'fresh-produce' },
  { id: 'meat-livestock', name: 'Meat', blurb: 'goat meat, beef…', icon: 'beef', tint: 'rose', parentId: 'fresh-produce' },
  { id: 'fish', name: 'Fish', blurb: 'catfish, tilapia…', icon: 'fish', tint: 'blue', parentId: 'fresh-produce' },
  { id: 'farm-supplies', name: 'Farm Supplies', blurb: 'seeds, feed, fertilizer, tools…', icon: 'tractor', tint: 'lilac' },
  { id: 'seeds', name: 'Seeds & Seedlings', blurb: 'maize seed, pepper seedlings…', icon: 'sprout', tint: 'green', parentId: 'farm-supplies' },
  { id: 'fertilizers', name: 'Fertilizers', blurb: 'NPK, urea, organic manure…', icon: 'flask', tint: 'lilac', parentId: 'farm-supplies' },
  { id: 'feeds', name: 'Animal Feed', blurb: 'layer mash, fish feed…', icon: 'package-open', tint: 'teal', parentId: 'farm-supplies' },
  { id: 'livestock', name: 'Chicks & Fingerlings', blurb: 'day-old chicks, fingerlings, goats…', icon: 'bird', tint: 'orange', parentId: 'farm-supplies' },
  { id: 'tools', name: 'Tools & Equipment', blurb: 'cutlasses, sprayers, hoes…', icon: 'shovel', tint: 'slate', parentId: 'farm-supplies' },
  { id: 'kits', name: 'Starter Kits', blurb: 'poultry, garden, fish pond…', icon: 'basket', tint: 'orange', parentId: 'farm-supplies' },
];

const names = ['Adaeze O.', 'Tunde A.', 'Halima B.', 'Chinedu E.', 'Folake M.', 'Ibrahim S.'];
const comments = [
  'Arrived fresh and well packed. Will order again.',
  'Good quality for the price.',
  'Delivery was on time and the rider was polite.',
  'Exactly what I needed for the farm.',
  'Very fresh!',
];

function reviewsFor(seed: number, count: number): Review[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `r${seed}-${i}`,
    author: names[(seed + i) % names.length],
    rating: 4 + ((seed + i) % 2),
    date: new Date(Date.UTC(2026, 10, 28 - ((seed * 3 + i * 5) % 27))).toISOString(),
    comment: comments[(seed + i) % comments.length],
  }));
}

type Seed = [
  name: string,
  categoryId: string,
  icon: IconName,
  variants: [string, number][],
  tags: string[],
  badge?: Product['badge'],
  inStock?: boolean,
];

const seeds: Seed[] = [
  ['Ugwu (Fluted Pumpkin Leaves)', 'vegetables', 'greens', [['Small bunch', 600], ['Large bunch', 1100], ['Bag', 9500]], ['fresh'], 'In Season'],
  ['Fresh Tomatoes', 'vegetables', 'cherry', [['1 kg', 1800], ['Small basket', 9500], ['Big basket', 42000]], ['fresh'], 'Off Season'],
  ['Scotch Bonnet Pepper', 'peppers', 'flame', [['500 g', 1400], ['1 kg', 2600], ['Paint bucket', 14000]], ['fresh'], 'In Season'],
  ['Red Onions', 'vegetables', 'onion', [['1 kg', 1500], ['5 kg', 7000], ['Half bag', 52000]], ['fresh', 'bulk']],
  ['Bell Peppers (Mixed Colours)', 'peppers', 'flame', [['1 kg', 4500], ['5 kg', 21000], ['Crate (~15 kg)', 58000]], ['fresh', 'bestseller'], 'Bestseller'],
  ['Okra', 'vegetables', 'leaf', [['500 g', 900], ['1 kg', 1700]], ['fresh'], 'In Season'],
  ['Carrots', 'vegetables', 'carrot', [['1 kg', 1600], ['5 kg', 7500]], ['fresh']],
  ['Pineapple', 'fruits', 'palm', [['1 piece', 1200], ['5 pieces', 5500]], ['fresh'], 'In Season'],
  ['Pawpaw', 'fruits', 'apple', [['1 piece', 1500], ['3 pieces', 4200]], ['fresh']],
  ['Sweet Oranges', 'fruits', 'citrus', [['10 pieces', 1500], ['Basket', 12000]], ['fresh', 'restock'], 'In Season'],
  ['Watermelon', 'fruits', 'slice', [['Medium', 2500], ['Large', 3800]], ['fresh'], 'Off Season'],
  ['Local Rice (Parboiled)', 'grains-tubers', 'wheat', [['5 kg', 9500], ['25 kg', 44000], ['50 kg', 86000]], ['bulk', 'bestseller'], 'Bestseller'],
  ['Yellow Maize', 'grains-tubers', 'corn', [['5 kg', 4500], ['50 kg', 42000]], ['bulk']],
  ['Yam Tubers', 'grains-tubers', 'nut', [['1 tuber', 3500], ['5 tubers', 16500], ['10 tubers', 31000]], ['bulk', 'restock']],
  ['Cassava (Fresh)', 'grains-tubers', 'nut', [['10 kg', 4000], ['50 kg', 18000]], ['bulk']],
  ['Brown Beans', 'grains-tubers', 'bean', [['1 kg', 2200], ['10 kg', 21000], ['50 kg', 100000]], ['bulk']],
  ['Farm Eggs', 'poultry-eggs', 'egg', [['Half crate', 3000], ['1 crate', 5800], ['5 crates', 28000]], ['fresh', 'bestseller'], 'Bestseller'],
  ['Broiler Chicken (Dressed)', 'poultry-eggs', 'drumstick', [['1 bird (~1.8 kg)', 9500], ['3 birds', 27500]], ['fresh']],
  ['Day-old Chicks', 'livestock', 'bird', [['10 chicks', 9000], ['50 chicks', 43000], ['100 chicks', 84000]], ['restock'], 'New'],
  ['Goat Meat', 'meat-livestock', 'ham', [['1 kg', 8500], ['3 kg', 25000]], ['fresh']],
  ['Live Goat', 'livestock', 'paw', [['Medium', 65000], ['Large', 95000]], ['restock'], undefined, false],
  ['Beef (Boneless)', 'meat-livestock', 'beef', [['1 kg', 7800], ['5 kg', 38000]], ['fresh']],
  ['Smoked Catfish', 'fish', 'fish', [['2 pieces', 4500], ['10 pieces', 21000]], ['restock'], 'New'],
  ['Fresh Tilapia', 'fish', 'fish', [['1 kg', 4200], ['5 kg', 20000]], ['fresh']],
  ['Catfish Fingerlings', 'livestock', 'fish', [['100 pcs', 6000], ['500 pcs', 28000], ['1,000 pcs', 54000]], ['bulk']],
  ['Hybrid Maize Seed', 'seeds', 'sprout', [['2 kg', 6500], ['10 kg', 30000]], ['restock']],
  ['Pepper Seedlings (Tray)', 'seeds', 'sprout', [['1 tray (72)', 3500], ['5 trays', 16500]], [], 'New'],
  ['Tomato Seed (Hybrid)', 'seeds', 'sprout', [['10 g', 4200], ['50 g', 19500]], []],
  ['NPK 15-15-15 Fertilizer', 'fertilizers', 'flask', [['5 kg', 6000], ['25 kg', 27500], ['50 kg', 53000]], ['bulk', 'bestseller'], 'Bestseller'],
  ['Urea Fertilizer', 'fertilizers', 'container', [['25 kg', 25000], ['50 kg', 48000]], ['bulk']],
  ['Organic Poultry Manure', 'fertilizers', 'recycle', [['25 kg', 4000], ['50 kg', 7500]], ['bulk']],
  ['Layer Mash Feed', 'feeds', 'package-open', [['25 kg', 13500], ['50 kg', 26000]], ['bulk', 'restock']],
  ['Floating Fish Feed (4 mm)', 'feeds', 'package', [['15 kg', 19000], ['50 kg', 61000]], ['bulk']],
  ['Broiler Starter Feed', 'feeds', 'package', [['25 kg', 15500]], ['bulk'], undefined, false],
  ['Knapsack Sprayer (16 L)', 'tools', 'sprayer', [['Manual', 18000], ['Battery powered', 42000]], [], 'New'],
  ['Cutlass', 'tools', 'axe', [['1 piece', 3500], ['Pack of 6', 19500]], []],
  ['Garden Hoe', 'tools', 'shovel', [['1 piece', 4500]], []],
  ['Backyard Poultry Starter Kit', 'kits', 'bird', [['25 birds', 68000], ['50 birds', 125000]], ['kit'], 'New'],
  ['Vegetable Garden Starter Kit', 'kits', 'greens', [['Balcony', 18500], ['Backyard', 39000]], ['kit'], 'New'],
  ['Catfish Pond Starter Kit', 'kits', 'fish', [['500 fingerlings', 95000], ['1,000 fingerlings', 178000]], ['kit']],
  ['Family Food Box', 'vegetables', 'basket', [['Small (2–3 people)', 24500], ['Large (5–6 people)', 46000]], ['kit', 'fresh'], 'Bestseller'],
  ['Drip Irrigation Kit (Small)', 'tools', 'droplets', [['Up to 100 m²', 55000], ['Up to 500 m²', 180000]], ['restock']],
  // Added for the two-level catalogue: more peppers from the Goldenshak greenhouses.
  ['Red Bell Pepper (Tatashe)', 'peppers', 'flame', [['1 kg', 4800], ['5 kg', 22500], ['Crate (~15 kg)', 62000]], ['fresh'], 'In Season'],
  ['Yellow Bell Pepper', 'peppers', 'flame', [['1 kg', 5000], ['5 kg', 23500]], ['fresh'], 'New'],
];

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const products: Product[] = seeds.map(([name, categoryId, icon, vs, tags, badge, inStock = true], i) => {
  const slug = slugify(name);
  const variants: Variant[] = vs.map(([label, price], j) => ({ id: `${slug}-v${j}`, label, price }));
  const reviews = reviewsFor(i, (i % 4) + 1);
  const rating = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : undefined;
  const catName = categories.find((c) => c.id === categoryId)?.name ?? '';
  return {
    id: `p${i + 1}`,
    slug,
    name,
    categoryId,
    icon,
    badge,
    tags,
    inStock,
    variants,
    reviews,
    rating,
    description: name.startsWith('Bell Peppers')
      ? 'Red, yellow and green bell peppers grown in our own greenhouses and shade-net houses, hand-picked at the right ripeness and packed in crates straight from the farm.\n\n' +
        'Sweet, crunchy and thick-walled: great for stir-fries, stews, salads and grilling. Sold by weight or by the crate for restaurants and resellers.'
      : `${name} from Goldenshak Farms and our partner growers. Sorted, cleaned and packed to order so it reaches you in good condition. ` +
      `Pick the size that fits your kitchen, shop or farm. Part of our ${catName} range.\n\n` +
      `Placeholder description: replace with real product details, storage tips and sourcing notes once the catalogue is finalised.`,
  };
});

// Product photos. Goldenshak's own farm photos come first; every other product uses a licensed Pexels photo
// (see docs/PHOTO_CREDITS.md). Replace entries with farm photos as they become available.
const farmPhotos: Record<string, string> = {
  'bell-peppers-mixed-colours': 'farm/peppers-square',
};
for (const p of products) p.image = farmPhotos[p.slug] ?? `products/${p.slug}`;

// Category card photos (reuse product photos so each category shows real produce).
const categoryPhotos: Record<string, string> = {
  'fresh-produce': 'banners/fresh-produce-wide', 'farm-supplies': 'banners/farm-inputs-wide',
  peppers: 'products/red-bell-pepper-tatashe', livestock: 'products/day-old-chicks',
  vegetables: 'products/ugwu-fluted-pumpkin-leaves', fruits: 'products/pineapple', 'grains-tubers': 'products/local-rice-parboiled',
  'poultry-eggs': 'products/farm-eggs', 'meat-livestock': 'products/beef-boneless', fish: 'products/fresh-tilapia',
  seeds: 'products/pepper-seedlings-tray', fertilizers: 'products/npk-15-15-15-fertilizer', feeds: 'products/layer-mash-feed',
  tools: 'products/garden-hoe', kits: 'products/family-food-box',
};
for (const c of categories) c.image = categoryPhotos[c.id];

/** Home-page collections. A collection filters by `tag` or by a list of `categories`. */
export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  tag?: string;
  categories?: string[];
  isNew?: boolean;
  /** Show the weekly-deal promo card at the start of the row. */
  promo?: boolean;
}

export const collections: Collection[] = [
  { id: 'kit', title: 'Starter Kits & Food Boxes', subtitle: 'Everything you need in one box, for your kitchen or your new farm project.', tag: 'kit', isNew: true },
  { id: 'fresh', title: 'Fresh From the Farm', subtitle: 'Harvested this week: vegetables, fruit, eggs and meat.', tag: 'fresh', promo: true },
  { id: 'bulk', title: 'Buy in Bulk, Save More', subtitle: 'Grains, feed and fertilizer in bigger bags at a better price per kilo.', tag: 'bulk' },
  { id: 'restock', title: 'Just Restocked', subtitle: 'Popular items that are back on the shelf.', tag: 'restock' },
  { id: 'inputs', title: 'Farm Inputs & Supplies', subtitle: 'Seeds, feed, fertilizer and tools for growers.', categories: ['farm-supplies'] },
];
