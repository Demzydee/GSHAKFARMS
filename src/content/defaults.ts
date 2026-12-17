// Starting content for the site. The server copies this into the database on first run; after that, staff edit it
// in the admin panel. Without a backend (mock mode) the storefront renders this directly.
import type { Coupon, SiteContent } from './types';

export const defaultContent: SiteContent = {
  settings: {
    storeName: 'Goldenshak Farms',
    announcement: { enabled: true, text: 'First order? Get 5% off with code', code: 'GOLDEN5' },
    contact: { phone: '', whatsapp: '', email: '', address: '', hours: 'Monday to Saturday, 8am to 6pm' },
    cities: ['Lagos', 'Abuja', 'Ibadan', 'Port Harcourt'],
    delivery: {
      freeThreshold: 50000,
      windows: [
        { label: 'Early', time: '7am – 10am', fee: 1500 },
        { label: 'Midday', time: '11am – 3pm', fee: 2000 },
        { label: 'Evening', time: '4pm – 7pm', fee: 2500 },
      ],
    },
    payments: { card: true, transfer: true, payOnDelivery: true, bankName: '', accountName: '', accountNumber: '' },
  },

  header: {
    searchPlaceholder: 'Search produce, groceries, hampers, farm supplies…',
    links: [
      { label: 'Fresh Farm Produce', to: '/shop?category=fresh-produce', icon: 'greens', badge: '' },
      { label: 'Farm Supplies', to: '/shop?category=farm-supplies', icon: 'sprout', badge: '' },
      { label: 'Box Deals & Hampers', to: '/shop?category=hampers', icon: 'gift', badge: 'New' },
      { label: 'Others', to: '/shop?category=others', icon: 'store', badge: '' },
    ],
  },

  footer: {
    blurb: 'From our greenhouses to your table. Goldenshak Farms grows and hand-picks fresh produce, curates trusted pantry brands and gift hampers, and supplies quality inputs to growers across Nigeria.',
    shopColumnTitle: 'Shop',
    shopColumnCount: 4,
    columns: [
      { title: 'Company', links: [
        { label: 'Our story', to: '/about' }, { label: 'Wholesale & bulk supply', to: '/contact?topic=wholesale' },
        { label: 'Corporate gifting', to: '/contact?topic=partnership' }, { label: 'Farm input advisory', to: '/contact?topic=farm-inputs' },
        { label: 'Contact us', to: '/contact' },
      ] },
      { title: 'Customer care', links: [
        { label: 'Order support', to: '/contact?topic=order' }, { label: 'Delivery information', to: '/policies/delivery' },
        { label: 'Returns & refunds', to: '/policies/returns' }, { label: 'Frequently asked questions', to: '/faq' },
        { label: 'Create an account', to: '/register' },
      ] },
      { title: 'Legal', links: [
        { label: 'Privacy policy', to: '/policies/privacy' }, { label: 'Terms & conditions', to: '/policies/terms' },
      ] },
    ],
    copyright: '© {year} Goldenshak Farms. All rights reserved.',
    tagline: 'Proudly grown in Nigeria 🇳🇬',
  },

  home: {
    slides: [
      { title: 'Fresh from our farm,\nstraight to your kitchen.', kicker: 'Grains, peppers and vegetables, delivered on your schedule.',
        cta: 'Shop fresh produce', to: '/shop?category=fresh-produce', style: 'maroon', photo: 'farm/peppers-wide',
        photoAlt: 'A crate of freshly harvested red, yellow and green bell peppers' },
      { title: 'Everything your\nfarm needs.', kicker: 'Seeds, feed, fertilizer and tools at fair prices.', cta: 'Shop farm supplies', to: '/shop?category=farm-supplies',
        style: 'maroon', photo: 'banners/farm-inputs-wide', photoAlt: 'Seedling trays, young crops, fertilizer granules, laying hens at a feeder and a farmer with a knapsack sprayer' },
    ],
    deal: { title: 'Up to 15% off fresh produce', subtitle: 'Ends Sunday night', link: '/shop?tag=fresh', countdown: true,
      photos: [{ image: 'products/farm-eggs', alt: 'Farm eggs' }, { image: 'products/fresh-tomatoes', alt: 'Fresh tomatoes' }, { image: 'products/ugwu-fluted-pumpkin-leaves', alt: 'Ugwu leaves' }] },
    sections: [
      // Kept simple on purpose: categories, the updates sign-up, all products, then best sellers and box deals. The other sections are switched off; staff can turn them
      // back on in Admin › Content › Home page.
      { id: 'categories', kind: 'categories', enabled: true, title: 'Shop by category', showSubcategories: false },
      { id: 'newsletter', kind: 'newsletter', enabled: true, kicker: 'Stay in the loop', title: 'Get slaughtering-day updates and our newsletter.',
        body: 'Know first when we slaughter, when fresh harvests land and when deals go live. Subscribe with your email or phone number. New subscribers get 5% off their first order.',
        photo: 'farm/peppers-wide', successText: 'Use code GOLDEN5 at checkout for 5% off.' },
      { id: 'products', kind: 'productGrid', enabled: true, title: 'Our products', count: 12 },
      { id: 'bestsellers', kind: 'collection', enabled: true, title: 'Best Sellers', subtitle: 'What our customers order most.',
        tag: 'bestseller', categories: [], isNew: false, showDeal: false },
      { id: 'hampers', kind: 'collection', enabled: true, title: 'Box Deals & Hampers', subtitle: 'Beautifully packed gift boxes that cost less than buying each item.',
        tag: 'hamper', categories: [], isNew: true, showDeal: false },
      { id: 'kit', kind: 'collection', enabled: false, title: 'Starter Kits & Food Boxes', subtitle: 'Everything you need in one box, for your kitchen or your new farm project.',
        tag: 'kit', categories: [], isNew: true, showDeal: false },
      { id: 'our-farm', kind: 'ourFarm', enabled: false, eyebrow: 'Our farm', title: 'Grown by us, not just sold by us.',
        body: 'Our bell peppers and vegetables grow in greenhouses and shade-net houses on the Goldenshak farm. Every plant is trellised, drip-fed and picked by hand, then packed into crates the same day.',
        bullets: ['Protected growing under greenhouse and shade net', 'Hand-picked at the right ripeness', 'Packed and delivered fresh from the farm'],
        ctaLabel: 'Learn about our farm', ctaLink: '/about',
        photos: [
          { image: 'farm/tunnel-portrait', alt: 'Young pepper plants in rows inside the Goldenshak greenhouse' },
          { image: 'farm/net-portrait', alt: 'A farm worker carrying a crate of bell peppers through the shade-net pepper farm' },
        ] },
      { id: 'fresh', kind: 'collection', enabled: false, title: 'Fresh From the Farm', subtitle: 'Harvested this week: vegetables, fruit, eggs and meat.',
        tag: 'fresh', categories: [], isNew: false, showDeal: true },
      { id: 'wholesale', kind: 'wholesale', enabled: false, icon: 'tractor', title: 'Buying for a farm, restaurant or shop?',
        body: 'Get wholesale prices, monthly supply plans and delivery to your farm gate.', ctaLabel: 'Talk to our sales team', ctaLink: '/contact?topic=wholesale' },
      { id: 'bulk', kind: 'collection', enabled: false, title: 'Buy in Bulk, Save More', subtitle: 'Grains, feed and fertilizer in bigger bags at a better price per kilo.',
        tag: 'bulk', categories: [], isNew: false, showDeal: false },
      { id: 'restock', kind: 'collection', enabled: false, title: 'Just Restocked', subtitle: 'Popular items that are back on the shelf.',
        tag: 'restock', categories: [], isNew: false, showDeal: false },
      { id: 'inputs', kind: 'collection', enabled: false, title: 'Farm Inputs & Supplies', subtitle: 'Seeds, feed, fertilizer and tools for growers.',
        tag: '', categories: ['farm-supplies'], isNew: false, showDeal: false },
      { id: 'value-props', kind: 'valueProps', enabled: false, items: [
        { icon: 'leaf', title: 'Straight from the farm', body: 'Grown by Goldenshak Farms and partner farmers we know by name.', ctaLabel: 'Our story', ctaLink: '/about' },
        { icon: 'wallet', title: 'Instant refunds', body: 'If an item is unavailable, we refund it to your wallet right away.', ctaLabel: 'Refund policy', ctaLink: '/policies/returns' },
        { icon: 'calendar', title: 'Scheduled delivery', body: 'Pick the day and time window that suits you.', ctaLabel: 'Delivery times and fees', ctaLink: '/policies/delivery' },
        { icon: 'truck', title: 'Bulk & farm orders', body: 'Bigger orders for restaurants, shops and growers.', ctaLabel: 'Get a wholesale quote', ctaLink: '/contact?topic=wholesale' },
      ] },
      { id: 'how', kind: 'howItWorks', enabled: false, title: 'How Goldenshak Farms works', subtitle: 'From our farm to your door in three steps.',
        steps: [
          { title: 'Fill your basket', body: 'Browse without an account. Add what you need and sign up only when you pay.', ctaLabel: 'Browse the shop', ctaLink: '/shop' },
          { title: 'Choose a delivery slot', body: 'Early, midday or evening. Early deliveries cost less, and orders over ₦50,000 ship free.', ctaLabel: 'See delivery fees', ctaLink: '/policies/delivery' },
          { title: 'Receive it fresh', body: 'We pack to order and deliver to your door, home or farm gate. Pay online or on delivery.', ctaLabel: 'Read the FAQ', ctaLink: '/faq' },
        ],
        primaryLabel: 'Start shopping', primaryLink: '/shop', secondaryLabel: 'Create a free account', secondaryLink: '/register' },
      { id: 'faq', kind: 'faqPreview', enabled: false, eyebrow: 'Questions', title: 'Good to know before you order',
        body: 'Delivery, payment and refunds in short. Still unsure? Our team replies within one working day.', count: 4 },
    ],
  },

  faq: {
    items: [
      { q: 'Where do you deliver?', a: 'Lagos, Abuja, Ibadan and Port Harcourt for now, with more cities coming.' },
      { q: 'When will my order arrive?', a: 'On the date and time window you choose at checkout. Orders placed before 6pm can be delivered the next day.' },
      { q: 'How much is delivery?', a: 'Early (7am to 10am) is ₦1,500, Midday ₦2,000 and Evening ₦2,500. Delivery is free on orders of ₦50,000 or more.' },
      { q: 'What if an item is unavailable?', a: 'We refund the value of that item to your wallet straight away.' },
      { q: 'Do you sell in bulk?', a: 'Yes. Grains, feed and fertilizer come in larger bags, peppers come by the crate, and you can contact us for wholesale supply plans.' },
      { q: 'Can I pay on delivery?', a: 'Yes, by cash or POS at your door. You can also pay by card or bank transfer.' },
    ],
  },

  about: {
    title: 'About Goldenshak Farms',
    heroImage: 'farm/net-wide',
    heroAlt: 'Harvesting bell peppers in the Goldenshak shade-net farm',
    blocks: [
      { id: 'intro', kind: 'text', enabled: true, heading: '',
        body: 'Goldenshak Farms is an agricultural enterprise committed to strengthening Nigeria’s food supply through efficient, sustainable and technology-driven farming. We produce quality, healthy agricultural products using modern farming practices and responsible production systems.' },
      { id: 'open-fields', kind: 'photo', enabled: true, image: 'farm/open-fields-livestock',
        alt: 'Aerial view of green open fields with grazing cattle and a farm' },
      { id: 'driven', kind: 'text', enabled: true, heading: 'Driven farming',
        body: 'From our open-field farms to our greenhouses and our livestock production unit, we are committed to producing organic, healthy agricultural products.' },
      { id: 'how', kind: 'text', enabled: true, heading: 'How we grow',
        body: 'Plants are grown on raised, mulched beds with drip lines and trellis strings, under greenhouse film or shade net that protects them from harsh sun and pests. Peppers are picked by hand and packed into crates the same day.' },
      { id: 'gallery', kind: 'gallery', enabled: true, images: [
        { image: 'farm/tunnel-portrait', alt: 'Inside a Goldenshak greenhouse' },
        { image: 'farm/peppers-square', alt: 'Freshly picked bell peppers' },
        { image: 'farm/net-portrait', alt: 'Shade-net pepper farm during harvest' },
      ] },
      { id: 'values', kind: 'text', enabled: true, heading: 'Who we work with',
        body: 'We work with businesses, distributors, retailers, restaurants and other food-sector partners, offering reliable product quality, consistent supply and dependable service.\n\nOur goal is to build lasting partnerships that create value across the food supply chain, while contributing to a more sustainable and food-secure Nigeria.' },
    ],
  },

  contact: {
    title: 'Contact us',
    formTitle: 'Send us a message',
    sideTitle: 'Other ways to reach us',
    replyNote: 'We reply within one working day.',
  },

  policies: {
    items: [
      { slug: 'delivery', title: 'Delivery Policy', sections: [
        { heading: 'Where we deliver', body: 'Lagos, Abuja, Ibadan and Port Harcourt. Farm-gate delivery is available for bulk and farm-input orders.' },
        { heading: 'Delivery windows and fees', body: 'Choose a date and a window at checkout: Early (7am to 10am) ₦1,500, Midday (11am to 3pm) ₦2,000 or Evening (4pm to 7pm) ₦2,500. Delivery is free on orders of ₦50,000 or more.' },
        { heading: 'Cut-off time', body: 'Orders placed before 6pm can be delivered the next day.' },
        { heading: 'If you are not available', body: 'Our rider will call you. If we cannot reach you, we will rebook the delivery for the next available window.' },
      ] },
      { slug: 'returns', title: 'Returns & Refunds', sections: [
        { heading: 'Unavailable items', body: 'If an item you ordered is unavailable, we refund its value to your wallet immediately.' },
        { heading: 'Quality issues', body: 'If fresh produce arrives damaged or below standard, tell us within 24 hours with a photo and we will replace it or refund it.' },
        { heading: 'Farm inputs', body: 'Unopened seeds, feed, fertilizer and tools can be returned within 7 days of delivery.' },
        { heading: 'How refunds are paid', body: 'Refunds go to your wallet straight away, or to your bank account within 5 working days if you ask.' },
      ] },
      { slug: 'privacy', title: 'Privacy Policy', sections: [
        { heading: 'What we collect', body: 'Your name, contact details and delivery address, plus your order history, so we can deliver your orders.' },
        { heading: 'How we use it', body: 'To process and deliver orders, contact you about them and, if you subscribe, send harvest alerts and offers.' },
        { heading: 'Sharing', body: 'We share delivery details only with our delivery partners. We never sell your data.' },
        { heading: 'Your choices', body: 'You can unsubscribe from emails at any time and ask us to delete your account by contacting us.' },
      ] },
      { slug: 'terms', title: 'Terms & Conditions', sections: [
        { heading: 'Orders', body: 'An order is confirmed once you receive an order reference. Prices are shown in naira and include VAT where it applies.' },
        { heading: 'Produce', body: 'Fresh produce is natural, so size and colour can vary slightly from the photos.' },
        { heading: 'Payment', body: 'Pay by card, bank transfer or on delivery. Bank-transfer orders are processed once payment is received.' },
        { heading: 'Changes', body: 'We may update these terms. The version on this page applies to new orders.' },
      ] },
    ],
  },
};

export const defaultCoupons: Coupon[] = [
  { code: 'GOLDEN5', description: '5% off your first order', type: 'percent', value: 5, minSubtotal: 0, startsAt: '', endsAt: '', maxUses: 0, active: true },
];
