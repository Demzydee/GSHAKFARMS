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
  { id: 'farm-supplies', name: 'Farm Supplies', blurb: 'seeds, fertilizers, tools, feed…', icon: 'tractor', tint: 'lilac' },
  { id: 'seeds', name: 'Seeds & Planting Materials', blurb: 'maize seed, pepper seedlings…', icon: 'sprout', tint: 'green', parentId: 'farm-supplies' },
  { id: 'fertilizers', name: 'Fertilizers & Agrochemicals', blurb: 'NPK, urea, organic manure…', icon: 'flask', tint: 'lilac', parentId: 'farm-supplies' },
  { id: 'tools', name: 'Tools & Equipment', blurb: 'cutlasses, sprayers, hoes…', icon: 'shovel', tint: 'slate', parentId: 'farm-supplies' },
  // Gift hampers and money-saving boxes.
  { id: 'hampers', name: 'Box Deals & Hampers', blurb: 'gift hampers and food boxes that save you money', icon: 'gift', tint: 'rose' },
  // Products from the brands we work with. No subcategories: groceries and drinks sit under Others.
  { id: 'partner-brands', name: 'Partner Brands', blurb: 'products from the brands we work with…', icon: 'tag', tint: 'coral' },
  // Household items (toiletries, cleaning and kitchen), then packaged food and drink.
  { id: 'others', name: 'Others', blurb: 'toiletries, cleaning, pasta, drinks, canned foods, cereals…', icon: 'store', tint: 'blue' },
  { id: 'toiletries', name: 'Toiletries', blurb: 'tissue, soap, toothpaste…', icon: 'droplets', tint: 'teal', parentId: 'others' },
  { id: 'cleaning-agents', name: 'Cleaning Agents', blurb: 'detergent, dish soap, bleach…', icon: 'recycle', tint: 'blue', parentId: 'others' },
  { id: 'household-kitchen', name: 'Household & Kitchen Items', blurb: 'storage containers, jars…', icon: 'basket', tint: 'slate', parentId: 'others' },
  { id: 'pasta-noodles', name: 'Pasta & Noodles', blurb: 'spaghetti, macaroni, noodles…', icon: 'wheat', tint: 'orange', parentId: 'others' },
  { id: 'beverages-dairy', name: 'Beverages & Dairy', blurb: 'milk powder, Milo, tea…', icon: 'package', tint: 'teal', parentId: 'others' },
  { id: 'condiments-canned', name: 'Condiments & Canned Foods', blurb: 'tomato paste, sardines, tuna, spreads…', icon: 'cherry', tint: 'coral', parentId: 'others' },
  { id: 'spices-ingredients', name: 'Spices & Ingredients', blurb: 'seasoning, oil, sugar, thyme, curry…', icon: 'flame', tint: 'rose', parentId: 'others' },
  { id: 'confectioneries', name: 'Confectioneries', blurb: 'biscuits, sweets…', icon: 'gift', tint: 'lilac', parentId: 'others' },
  { id: 'cereals', name: 'Cereals', blurb: 'corn flakes, oats…', icon: 'sun', tint: 'orange', parentId: 'others' },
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
  /** [label, price] or [label, price, was-price] for a box deal shown at a saving. */
  variants: [string, number, number?][],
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
  ['Day-old Chicks', 'farm-supplies', 'bird', [['10 chicks', 9000], ['50 chicks', 43000], ['100 chicks', 84000]], ['restock'], 'New'],
  ['Goat Meat', 'meat-livestock', 'ham', [['1 kg', 8500], ['3 kg', 25000]], ['fresh']],
  ['Live Goat', 'farm-supplies', 'paw', [['Medium', 65000], ['Large', 95000]], ['restock'], undefined, false],
  ['Beef (Boneless)', 'meat-livestock', 'beef', [['1 kg', 7800], ['5 kg', 38000]], ['fresh']],
  ['Smoked Catfish', 'fish', 'fish', [['2 pieces', 4500], ['10 pieces', 21000]], ['restock'], 'New'],
  ['Fresh Tilapia', 'fish', 'fish', [['1 kg', 4200], ['5 kg', 20000]], ['fresh']],
  ['Catfish Fingerlings', 'farm-supplies', 'fish', [['100 pcs', 6000], ['500 pcs', 28000], ['1,000 pcs', 54000]], ['bulk']],
  ['Hybrid Maize Seed', 'seeds', 'sprout', [['2 kg', 6500], ['10 kg', 30000]], ['restock']],
  ['Pepper Seedlings (Tray)', 'seeds', 'sprout', [['1 tray (72)', 3500], ['5 trays', 16500]], [], 'New'],
  ['Tomato Seed (Hybrid)', 'seeds', 'sprout', [['10 g', 4200], ['50 g', 19500]], []],
  ['NPK 15-15-15 Fertilizer', 'fertilizers', 'flask', [['5 kg', 6000], ['25 kg', 27500], ['50 kg', 53000]], ['bulk', 'bestseller'], 'Bestseller'],
  ['Urea Fertilizer', 'fertilizers', 'container', [['25 kg', 25000], ['50 kg', 48000]], ['bulk']],
  ['Organic Poultry Manure', 'fertilizers', 'recycle', [['25 kg', 4000], ['50 kg', 7500]], ['bulk']],
  ['Layer Mash Feed', 'farm-supplies', 'package-open', [['25 kg', 13500], ['50 kg', 26000]], ['bulk', 'restock']],
  ['Floating Fish Feed (4 mm)', 'farm-supplies', 'package', [['15 kg', 19000], ['50 kg', 61000]], ['bulk']],
  ['Broiler Starter Feed', 'farm-supplies', 'package', [['25 kg', 15500]], ['bulk'], undefined, false],
  ['Knapsack Sprayer (16 L)', 'tools', 'sprayer', [['Manual', 18000], ['Battery powered', 42000]], [], 'New'],
  ['Cutlass', 'tools', 'axe', [['1 piece', 3500], ['Pack of 6', 19500]], []],
  ['Garden Hoe', 'tools', 'shovel', [['1 piece', 4500]], []],
  ['Backyard Poultry Starter Kit', 'farm-supplies', 'bird', [['25 birds', 68000], ['50 birds', 125000]], ['kit'], 'New'],
  ['Vegetable Garden Starter Kit', 'farm-supplies', 'greens', [['Balcony', 18500], ['Backyard', 39000]], ['kit'], 'New'],
  ['Catfish Pond Starter Kit', 'farm-supplies', 'fish', [['500 fingerlings', 95000], ['1,000 fingerlings', 178000]], ['kit']],
  ['Family Food Box', 'hampers', 'basket', [['Small (2–3 people)', 24500, 27500], ['Large (5–6 people)', 46000, 52000]], ['kit', 'fresh', 'hamper', 'bestseller'], 'Bestseller'],
  ['Drip Irrigation Kit (Small)', 'tools', 'droplets', [['Up to 100 m²', 55000], ['Up to 500 m²', 180000]], ['restock']],
  // Added for the two-level catalogue: more peppers from the Goldenshak greenhouses.
  ['Red Bell Pepper (Tatashe)', 'peppers', 'flame', [['1 kg', 4800], ['5 kg', 22500], ['Crate (~15 kg)', 62000]], ['fresh'], 'In Season'],
  ['Yellow Bell Pepper', 'peppers', 'flame', [['1 kg', 5000], ['5 kg', 23500]], ['fresh'], 'New'],
  // Branded groceries from other food companies (under Others).
  ['Golden Penny Spaghetti', 'pasta-noodles', 'wheat', [['500 g pack', 1300], ['Carton (20 packs)', 25000]], ['grocery', 'bestseller'], 'Bestseller'],
  ['Dangote Spaghetti', 'pasta-noodles', 'wheat', [['500 g pack', 1150], ['Carton (20 packs)', 22000]], ['grocery']],
  ['Golden Penny Macaroni', 'pasta-noodles', 'wheat', [['500 g pack', 1300], ['Carton (20 packs)', 25000]], ['grocery']],
  ['Indomie Instant Noodles (Chicken)', 'pasta-noodles', 'package', [['Pack of 10 (70 g)', 3200], ['Carton (40 packs)', 12000]], ['grocery']],
  ['Kings Vegetable Oil', 'spices-ingredients', 'droplets', [['1 litre', 3800], ['3 litres', 10500], ['5 litres', 17000]], ['grocery', 'bestseller'], 'Bestseller'],
  ['Blue Band Spread for Bread', 'condiments-canned', 'package', [['250 g', 1800], ['450 g', 3200], ['900 g', 6000]], ['grocery', 'bestseller'], 'Bestseller'],
  ['Peak Full Cream Milk Powder', 'beverages-dairy', 'package', [['400 g refill', 4500], ['900 g tin', 11000]], ['grocery']],
  ['Milo Chocolate Malt Drink', 'beverages-dairy', 'package', [['400 g refill', 4200], ['800 g refill', 8000]], ['grocery']],
  ['Lipton Yellow Label Tea', 'beverages-dairy', 'leaf', [['25 tea bags', 1500], ['100 tea bags', 5000]], ['grocery']],
  ['Quaker Oats', 'cereals', 'wheat', [['500 g', 3500], ['1 kg', 6500]], ['grocery'], 'New'],
  ['Maggi Star Seasoning Cubes', 'spices-ingredients', 'package', [['50 cubes', 1200], ['100 cubes', 2300]], ['grocery']],
  ['Gino Tomato Paste', 'condiments-canned', 'cherry', [['210 g tin', 900], ['Pack of 12 tins', 10200]], ['grocery']],
  ['Semovita', 'spices-ingredients', 'wheat', [['1 kg', 2200], ['2 kg', 4200], ['10 kg', 20000]], ['grocery']],
  ['Dangote Granulated Sugar', 'spices-ingredients', 'package', [['500 g', 1100], ['1 kg', 2100]], ['grocery']],
  // Box deals and hampers: beautifully packed gift boxes, priced below the items bought one by one.
  ['Christmas Celebration Hamper', 'hampers', 'gift', [['Standard', 45000, 52000], ['Deluxe', 85000, 98000]], ['hamper', 'bestseller'], 'Bestseller'],
  ['Classic Gift Hamper', 'hampers', 'gift', [['Small', 25000, 29000], ['Large', 48000, 55000]], ['hamper'], 'New'],
  ['Breakfast Hamper', 'hampers', 'gift', [['One box', 32000, 36500]], ['hamper']],
  ['Pantry Essentials Box', 'hampers', 'basket', [['Small', 38000, 43000], ['Family', 72000, 82000]], ['hamper']],
  ['Fresh Fruit Hamper', 'hampers', 'basket', [['Medium', 22000, 25000], ['Large', 35000, 40000]], ['hamper', 'fresh'], 'In Season'],
  // Household, cleaning and more groceries (added with the Others subcategories). Keep new products at the end so ids stay stable.
  ['Rose Plus Toilet Tissue', 'toiletries', 'package', [['Pack of 4 rolls', 1800], ['Bale of 48 rolls', 19500]], ['grocery']],
  ['Bathing Soap (Assorted)', 'toiletries', 'package', [['1 bar', 600], ['Pack of 6 bars', 3400]], ['grocery']],
  ['Close-Up Toothpaste', 'toiletries', 'package', [['140 g', 1300], ['Pack of 3', 3700]], ['grocery']],
  ['Liquid Laundry Detergent', 'cleaning-agents', 'droplets', [['1 litre', 3200], ['5 litres', 14500]], ['grocery']],
  ['Morning Fresh Dishwashing Liquid', 'cleaning-agents', 'droplets', [['450 ml', 1700], ['900 ml', 3100]], ['grocery']],
  ['Hypo Bleach', 'cleaning-agents', 'container', [['1 litre', 1400], ['Pack of 6', 8000]], ['grocery']],
  ['Titus Sardines', 'condiments-canned', 'fish', [['125 g tin', 1500], ['Pack of 10 tins', 14000]], ['grocery']],
  ['Canned Tuna Chunks', 'condiments-canned', 'fish', [['185 g tin', 2200], ['Pack of 6 tins', 12500]], ['grocery']],
  ['Dried Thyme & Curry', 'spices-ingredients', 'leaf', [['Thyme + curry (2 sachets)', 900], ['Pack of 10 each', 8000]], ['grocery'], 'New'],
  ['Cabin Biscuits', 'confectioneries', 'package', [['1 pack', 700], ['Carton (24 packs)', 15500]], ['grocery']],
  ['Assorted Sweets', 'confectioneries', 'gift', [['Pack of 50', 1500], ['Jar of 300', 8000]], ['grocery']],
  ["Kellogg's Corn Flakes", 'cereals', 'wheat', [['350 g', 3800], ['750 g', 7500]], ['grocery'], 'New'],
  ['Food Storage Containers (Set of 10)', 'household-kitchen', 'basket', [['Set of 10', 7500]], ['grocery']],
  ['Glass Storage Jars (Set of 6)', 'household-kitchen', 'container', [['Set of 6', 9800]], ['grocery']],
];

/** Written descriptions for the products that need more than the standard text. */
const descriptions: Record<string, string> = {
  'Christmas Celebration Hamper':
    'A festive gift box, wrapped with ribbon and a gift card for your message. Perfect for family, friends, staff and clients this season.\n\n' +
    'Standard: 5 kg local rice, Golden Penny spaghetti, Kings vegetable oil (1 litre), Peak milk powder, Milo, Lipton tea, Blue Band and a crate of farm eggs. ' +
    'Deluxe adds a dressed broiler chicken, a basket of fresh fruit and more of everything. Costs less than buying each item on its own.',
  'Classic Gift Hamper':
    'A neatly wrapped gift box of everyday favourites, finished with ribbon and a gift tag. A thoughtful present for birthdays, thank-yous and visits.\n\n' +
    'Small: spaghetti, vegetable oil, Milo, Peak milk, tea and seasoning. Large: double the groceries plus rice and fresh fruit.',
  'Breakfast Hamper':
    'Everything for easy breakfasts in one pretty box: Milo, Peak milk powder, Lipton tea, Quaker oats, Blue Band, sugar and a crate of farm eggs. ' +
    'A lovely gift for new parents, newlyweds or anyone starting a new home.',
  'Pantry Essentials Box':
    'Stock up the kitchen in one order and save: local rice, spaghetti, vegetable oil, tomato paste, seasoning cubes, Semovita, sugar and beans.\n\n' +
    'Small suits 2–3 people for about two weeks. Family suits 5–6 people.',
  'Fresh Fruit Hamper':
    'A woven basket of the season\'s best fruit from our farm and partner growers: pineapple, pawpaw, sweet oranges, watermelon and more, wrapped and ready to give.',
  'Blue Band Spread for Bread':
    'Blue Band (Blueband) spread: the soft, creamy butter-style spread for bread, toast and baking. Buy one tub for the house or the big 900 g tub for the family.\n\n' +
    'Placeholder description: confirm the pack sizes and prices with the supplier.',
  'Kings Vegetable Oil':
    'Kings pure vegetable oil for frying, stews and baking. Light, clear and cholesterol-free, in bottles for the home and 5 litre kegs for bigger kitchens.\n\n' +
    'Placeholder description: confirm the pack sizes and prices with the supplier.',
  'Family Food Box':
    'Fresh vegetables, peppers, tomatoes, onions, eggs and fruit for the week, packed in one box and delivered to your door. Cheaper than buying each item separately.',
};

/** Branded groceries are made by other companies: describe them as items we stock, not grow. */
const groceryText = (name: string) =>
  `${name}, the brand you know, sold in the sizes below. Buy a single pack for the house or a carton for your shop or kitchen, and get it delivered with your farm produce.\n\n` +
  `Placeholder description: replace with the pack size details and current price list once confirmed with the supplier.`;

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const products: Product[] = seeds.map(([name, categoryId, icon, vs, tags, badge, inStock = true], i) => {
  const slug = slugify(name);
  const variants: Variant[] = vs.map(([label, price, compareAt], j) => ({ id: `${slug}-v${j}`, label, price, ...(compareAt ? { compareAt } : {}) }));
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
    description: descriptions[name] ?? (tags.includes('grocery') ? groceryText(name) : null) ?? (name.startsWith('Bell Peppers')
      ? 'Red, yellow and green bell peppers grown in our own greenhouses and shade-net houses, hand-picked at the right ripeness and packed in crates straight from the farm.\n\n' +
        'Sweet, crunchy and thick-walled: great for stir-fries, stews, salads and grilling. Sold by weight or by the crate for restaurants and resellers.'
      : `${name} from Goldenshak Farms and our partner growers. Sorted, cleaned and packed to order so it reaches you in good condition. ` +
      `Pick the size that fits your kitchen, shop or farm. Part of our ${catName} range.\n\n` +
      `Placeholder description: replace with real product details, storage tips and sourcing notes once the catalogue is finalised.`),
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
  peppers: 'products/red-bell-pepper-tatashe',
  vegetables: 'products/ugwu-fluted-pumpkin-leaves', fruits: 'products/pineapple', 'grains-tubers': 'products/local-rice-parboiled',
  'poultry-eggs': 'products/farm-eggs', 'meat-livestock': 'products/beef-boneless', fish: 'products/fresh-tilapia',
  seeds: 'products/pepper-seedlings-tray', fertilizers: 'products/npk-15-15-15-fertilizer', tools: 'products/garden-hoe',
  'partner-brands': 'banners/groceries-wide', others: 'banners/household-wide', hampers: 'banners/hampers-wide',
  'pasta-noodles': 'products/golden-penny-spaghetti', 'beverages-dairy': 'products/milo-chocolate-malt-drink', toiletries: 'products/rose-plus-toilet-tissue',
  'cleaning-agents': 'products/liquid-laundry-detergent', 'condiments-canned': 'products/titus-sardines',
  'spices-ingredients': 'products/dried-thyme-curry', confectioneries: 'products/cabin-biscuits',
  cereals: 'products/kellogg-s-corn-flakes', 'household-kitchen': 'products/glass-storage-jars-set-of-6',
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
  { id: 'bestsellers', title: 'Best Sellers', subtitle: 'What our customers order most.', tag: 'bestseller' },
  { id: 'hampers', title: 'Box Deals & Hampers', subtitle: 'Beautifully packed gift boxes that cost less than buying each item.', tag: 'hamper' },
  { id: 'kit', title: 'Starter Kits & Food Boxes', subtitle: 'Everything you need in one box, for your kitchen or your new farm project.', tag: 'kit', isNew: true },
  { id: 'fresh', title: 'Fresh From the Farm', subtitle: 'Harvested this week: vegetables, fruit, eggs and meat.', tag: 'fresh', promo: true },
  { id: 'bulk', title: 'Buy in Bulk, Save More', subtitle: 'Grains, feed and fertilizer in bigger bags at a better price per kilo.', tag: 'bulk' },
  { id: 'restock', title: 'Just Restocked', subtitle: 'Popular items that are back on the shelf.', tag: 'restock' },
  { id: 'inputs', title: 'Farm Inputs & Supplies', subtitle: 'Seeds, feed, fertilizer and tools for growers.', categories: ['farm-supplies'] },
];
