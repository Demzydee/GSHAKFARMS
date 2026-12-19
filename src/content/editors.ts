// Field descriptions for everything staff can edit. The admin panel builds its forms from these, and the
// server validates every save against them (see ./schema.ts).
import type { ContentKey } from './types';
import type { FieldDef, Option, Schema } from './schema';

const opts = (...pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));
const link = (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: 'link', hint, placeholder: '/shop' });
const LINK_HINT = 'A page on this site, such as /shop?category=fruits or /about, or a full web address.';
const images = (key: string, label: string, itemName = 'photo'): FieldDef => ({
  key, label, type: 'list', itemName, fields: [
    { key: 'image', label: 'Photo', type: 'image', required: true },
    { key: 'alt', label: 'Describe the photo', type: 'text', hint: 'Read aloud to blind visitors and shown if the photo fails to load.' },
  ],
});

/* ---------- Catalogue ---------- */

export const tintOptions = opts(['green', 'Green'], ['teal', 'Teal'], ['orange', 'Orange'], ['coral', 'Coral'], ['rose', 'Rose'],
  ['blue', 'Blue'], ['lilac', 'Lilac'], ['slate', 'Slate']);
export const badgeOptions = opts(['In Season', 'In Season'], ['Off Season', 'Off Season'], ['New', 'New'], ['Bestseller', 'Bestseller']);

export const productSchema: Schema = [
  { key: 'name', label: 'Product name', type: 'text', required: true, max: 120, wide: true },
  { key: 'slug', label: 'Web address', type: 'text', max: 80, hint: 'The last part of the product’s link, e.g. fresh-tomatoes. Leave blank to make one from the name.' },
  { key: 'categoryId', label: 'Category', type: 'select', source: 'categories', required: true },
  { key: 'image', label: 'Main photo', type: 'image', wide: true },
  { ...(images('gallery', 'More photos', 'photo') as Extract<FieldDef, { type: 'list' }>), max: 8, hint: 'Extra photos shoppers can flick through on the product page.' },
  { key: 'icon', label: 'Icon (shown when there is no photo)', type: 'select', source: 'icons' },
  { key: 'badge', label: 'Badge', type: 'select', options: badgeOptions, allowEmpty: true },
  { key: 'description', label: 'Description', type: 'textarea', rows: 6, wide: true, hint: 'Leave an empty line between paragraphs.' },
  { key: 'variants', label: 'Sizes and prices', type: 'list', itemName: 'size', titleKey: 'label', required: true, wide: true, fields: [
    { key: 'id', label: 'Code', type: 'text', max: 100, hidden: true },
    { key: 'label', label: 'Size name', type: 'text', required: true, placeholder: 'e.g. 1 kg, 25 kg bag' },
    { key: 'price', label: 'Price (₦)', type: 'number', min: 1, max: 100_000_000, money: true, required: true },
    { key: 'compareAt', label: 'Was price (₦)', type: 'number', min: 0, max: 100_000_000, money: true,
      hint: 'Optional. For a sale, put the old price here: it shows crossed out next to the price. Leave 0 for no sale.' },
  ] },
  { key: 'tags', label: 'Home-page tags', type: 'strings', placeholder: 'fresh', wide: true,
    hint: 'Tags put the product in home-page rows. Used now: fresh, bulk, restock, kit, bestseller.' },
  { key: 'inStock', label: 'In stock', type: 'boolean' },
  { key: 'published', label: 'Show on the website', type: 'boolean', hint: 'Turn off to hide the product without deleting it.' },
  { key: 'reviews', label: 'Customer reviews', type: 'list', itemName: 'review', titleKey: 'author', wide: true, fields: [
    { key: 'id', label: 'Code', type: 'text', max: 100, hidden: true },
    { key: 'author', label: 'Name', type: 'text', required: true },
    { key: 'rating', label: 'Stars (1 to 5)', type: 'number', min: 1, max: 5, required: true },
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'comment', label: 'Comment', type: 'textarea', rows: 2 },
  ] },
];

export const categorySchema: Schema = [
  { key: 'name', label: 'Category name', type: 'text', required: true, max: 80 },
  { key: 'id', label: 'Web address', type: 'text', max: 60, hint: 'Used in links like /shop?category=fruits. Leave blank to make one from the name. Changing it later breaks old links.' },
  { key: 'parentId', label: 'Sits under', type: 'select', source: 'topCategories', allowEmpty: true,
    hint: 'Leave empty for a main category (like Fresh Farm Produce). Pick one to make this a subcategory under it (like Peppers).' },
  { key: 'blurb', label: 'Short description', type: 'text', max: 120, placeholder: 'pineapple, pawpaw, oranges…' },
  { key: 'image', label: 'Photo', type: 'image' },
  { key: 'icon', label: 'Icon', type: 'select', source: 'icons' },
  { key: 'tint', label: 'Card colour', type: 'select', options: tintOptions },
  { key: 'visible', label: 'Show on the website', type: 'boolean' },
];

export const couponSchema: Schema = [
  { key: 'code', label: 'Code', type: 'text', required: true, max: 40, hint: 'What customers type at checkout. Letters and numbers only.' },
  { key: 'description', label: 'Description', type: 'text', max: 160, placeholder: '5% off your first order' },
  { key: 'type', label: 'Discount type', type: 'select', options: opts(['percent', 'Percentage off'], ['fixed', 'Fixed amount off (₦)']) },
  { key: 'value', label: 'Amount', type: 'number', min: 0, max: 10_000_000, required: true, hint: 'A percentage (e.g. 10) or a naira amount (e.g. 2000).' },
  { key: 'minSubtotal', label: 'Minimum order (₦)', type: 'number', min: 0, money: true, hint: '0 for no minimum.' },
  { key: 'startsAt', label: 'Starts on', type: 'date', hint: 'Optional.' },
  { key: 'endsAt', label: 'Ends on', type: 'date', hint: 'Optional. The code stops working after this day.' },
  { key: 'maxUses', label: 'Maximum uses', type: 'number', min: 0, hint: '0 for unlimited.' },
  { key: 'active', label: 'Active', type: 'boolean' },
];

/* ---------- Site content ---------- */

const slideStyles = opts(['maroon', 'Deep maroon, white button'], ['maroon-coral', 'Deep maroon, coral button'], ['coral', 'Coral'],
  ['red', 'Goldenshak red'], ['green', 'Farm green']);

const homeSchema: Schema = [
  { key: 'slides', label: 'Hero slides', type: 'list', itemName: 'slide', titleKey: 'title', max: 8,
    hint: 'The large rotating banner at the top of the home page.', fields: [
      { key: 'title', label: 'Headline', type: 'textarea', rows: 2, required: true, max: 120, hint: 'Press Enter to start a new line.' },
      { key: 'kicker', label: 'Text under the headline', type: 'text', max: 200 },
      { key: 'cta', label: 'Button text', type: 'text', required: true },
      link('to', 'Button link', LINK_HINT),
      { key: 'style', label: 'Colours', type: 'select', options: slideStyles },
      { key: 'photo', label: 'Background photo', type: 'image', required: true, hint: 'Use a wide, landscape photo. Text sits on the left, so keep the subject towards the right.' },
      { key: 'photoAlt', label: 'Describe the photo', type: 'text' },
    ] },
  { key: 'deal', label: 'Deal of the week card', type: 'group', hint: 'Shown at the start of any product row that has “Show the deal card” ticked.', fields: [
    { key: 'title', label: 'Headline', type: 'text', required: true },
    { key: 'subtitle', label: 'Small print', type: 'text' },
    link('link', 'Link', LINK_HINT),
    { ...(images('photos', 'Photos', 'photo') as Extract<FieldDef, { type: 'list' }>), max: 3, hint: 'Up to 3 product photos, shown as small circles on the card.' },
    { key: 'countdown', label: 'Show a countdown to Sunday midnight', type: 'boolean' },
  ] },
  { key: 'sections', label: 'Home page sections', type: 'blocks', itemName: 'section',
    hint: 'Sections appear on the home page in this order. Move them up or down, hide them, or add new ones.', kinds: {
      categories: { label: 'Category cards', description: 'The main categories as big cards, optionally with their subcategories as buttons underneath.', fields: [
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'showSubcategories', label: 'Show subcategory buttons under the cards', type: 'boolean',
          hint: 'Rows of buttons such as Peppers, Fertilizers and Pasta & Noodles. Off keeps the home page simpler.' },
      ] },
      productGrid: { label: 'Product grid', description: 'A simple grid of products with tabs for each main category, and a button to see them all.', fields: [
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'count', label: 'How many products to show', type: 'number', min: 4, max: 48 },
      ] },
      collection: { label: 'Product row', description: 'A row of products picked by tag or category.', fields: [
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'subtitle', label: 'Subheading', type: 'text' },
        { key: 'tag', label: 'Show products with this tag', type: 'text', hint: 'e.g. fresh, bulk, restock, kit. Leave empty to pick categories instead.' },
        { key: 'categories', label: '…or from these categories', type: 'multiselect', source: 'categories', hint: 'A main category includes its subcategories.' },
        { key: 'isNew', label: 'Mark the row as “New”', type: 'boolean' },
        { key: 'showDeal', label: 'Show the deal card', type: 'boolean' },
      ] },
      ourFarm: { label: 'Our farm story', description: 'Text, a checklist and two photos.', fields: [
        { key: 'eyebrow', label: 'Small heading', type: 'text' },
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'textarea', rows: 4 },
        { key: 'bullets', label: 'Checklist', type: 'strings' },
        { key: 'ctaLabel', label: 'Button text', type: 'text' },
        link('ctaLink', 'Button link', LINK_HINT),
        images('photos', 'Photos'),
      ] },
      wholesale: { label: 'Call-out strip', description: 'One line with an icon and a button, e.g. wholesale.', fields: [
        { key: 'icon', label: 'Icon', type: 'select', source: 'icons' },
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'text', max: 300 },
        { key: 'ctaLabel', label: 'Button text', type: 'text' },
        link('ctaLink', 'Button link', LINK_HINT),
      ] },
      banner: { label: 'Promo banner', description: 'A wide banner with a photo, text and button.', fields: [
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'textarea', rows: 2 },
        { key: 'image', label: 'Photo', type: 'image' },
        { key: 'tone', label: 'Style', type: 'select', options: opts(['dark', 'Dark, with the photo behind'], ['light', 'Light coral panel']) },
        { key: 'ctaLabel', label: 'Button text', type: 'text' },
        link('ctaLink', 'Button link', LINK_HINT),
      ] },
      valueProps: { label: 'Why shop with us', description: 'Up to four reasons, each with an icon and a link.', fields: [
        { key: 'items', label: 'Reasons', type: 'list', itemName: 'reason', titleKey: 'title', max: 8, fields: [
          { key: 'icon', label: 'Icon', type: 'select', source: 'icons' },
          { key: 'title', label: 'Heading', type: 'text', required: true },
          { key: 'body', label: 'Text', type: 'text', max: 200 },
          { key: 'ctaLabel', label: 'Link text', type: 'text' },
          link('ctaLink', 'Link', LINK_HINT),
        ] },
      ] },
      howItWorks: { label: 'How it works', description: 'Numbered steps with two buttons.', fields: [
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'subtitle', label: 'Subheading', type: 'text' },
        { key: 'steps', label: 'Steps', type: 'list', itemName: 'step', titleKey: 'title', max: 6, fields: [
          { key: 'title', label: 'Heading', type: 'text', required: true },
          { key: 'body', label: 'Text', type: 'text', max: 200 },
          { key: 'ctaLabel', label: 'Link text', type: 'text' },
          link('ctaLink', 'Link', LINK_HINT),
        ] },
        { key: 'primaryLabel', label: 'Main button text', type: 'text' },
        link('primaryLink', 'Main button link'),
        { key: 'secondaryLabel', label: 'Second button text', type: 'text' },
        link('secondaryLink', 'Second button link'),
      ] },
      faqPreview: { label: 'FAQ preview', description: 'The first few questions from the FAQ page.', fields: [
        { key: 'eyebrow', label: 'Small heading', type: 'text' },
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'text', max: 300 },
        { key: 'count', label: 'How many questions to show', type: 'number', min: 1, max: 12 },
      ] },
      newsletter: { label: 'Updates sign-up', description: 'Sign-up band for slaughtering-day updates and the newsletter, by email or phone, with a background photo.', fields: [
        { key: 'kicker', label: 'Small heading', type: 'text' },
        { key: 'title', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'textarea', rows: 3 },
        { key: 'photo', label: 'Background photo', type: 'image' },
        { key: 'successText', label: 'Message after signing up', type: 'text' },
      ] },
    } },
];

const settingsSchema: Schema = [
  { key: 'storeName', label: 'Store name', type: 'text', required: true },
  { key: 'announcement', label: 'Announcement bar', type: 'group', hint: 'The thin coral bar at the very top of every page.', fields: [
    { key: 'enabled', label: 'Show the announcement bar', type: 'boolean' },
    { key: 'text', label: 'Message', type: 'text', max: 160 },
    { key: 'code', label: 'Coupon code to show (optional)', type: 'text', max: 40, hint: 'Create the code under Coupons so it works at checkout.' },
  ] },
  { key: 'contact', label: 'Contact details', type: 'group', hint: 'Shown on the Contact page.', fields: [
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'whatsapp', label: 'WhatsApp number', type: 'text', hint: 'With country code, e.g. 2348012345678.' },
    { key: 'email', label: 'Email', type: 'text' },
    { key: 'address', label: 'Farm office address', type: 'textarea', rows: 2 },
    { key: 'hours', label: 'Opening hours', type: 'text' },
  ] },
  { key: 'cities', label: 'Delivery cities', type: 'strings', required: true, hint: 'Shown in the city picker in the header.' },
  { key: 'delivery', label: 'Delivery fees', type: 'group', fields: [
    { key: 'freeThreshold', label: 'Free delivery on orders over (₦)', type: 'number', min: 0, money: true, hint: '0 turns free delivery off.' },
    { key: 'windows', label: 'Delivery windows', type: 'list', itemName: 'window', titleKey: 'label', required: true, max: 8, fields: [
      { key: 'label', label: 'Name', type: 'text', required: true, placeholder: 'Early' },
      { key: 'time', label: 'Times', type: 'text', placeholder: '7am – 10am' },
      { key: 'fee', label: 'Fee (₦)', type: 'number', min: 0, money: true },
    ] },
  ] },
  { key: 'payments', label: 'Payment methods', type: 'group', hint: 'What shoppers can choose at checkout.', fields: [
    { key: 'card', label: 'Card, bank and USSD payments (Paystack)', type: 'boolean', hint: 'Needs the Paystack keys in the server settings. Paid orders are marked Paid automatically.' },
    { key: 'transfer', label: 'Bank transfer', type: 'boolean', hint: 'Shoppers see the account below after ordering. Mark the order Paid once the money arrives.' },
    { key: 'payOnDelivery', label: 'Pay on delivery', type: 'boolean' },
    { key: 'bankName', label: 'Bank name (for transfers)', type: 'text', max: 80 },
    { key: 'accountName', label: 'Account name', type: 'text', max: 120 },
    { key: 'accountNumber', label: 'Account number', type: 'text', max: 20 },
  ] },
];

const headerSchema: Schema = [
  { key: 'searchPlaceholder', label: 'Search box hint', type: 'text' },
  { key: 'links', label: 'Menu links', type: 'list', itemName: 'link', titleKey: 'label', max: 8,
    hint: 'Shown after the Categories menu.', fields: [
      { key: 'label', label: 'Text', type: 'text', required: true },
      link('to', 'Link', LINK_HINT),
      { key: 'icon', label: 'Icon', type: 'select', source: 'icons', allowEmpty: true },
      { key: 'badge', label: 'Badge (optional)', type: 'text', max: 12, placeholder: 'New' },
    ] },
];

const footerSchema: Schema = [
  { key: 'blurb', label: 'Text under the logo', type: 'textarea', rows: 2 },
  { key: 'shopColumnTitle', label: 'Category column heading', type: 'text' },
  { key: 'shopColumnCount', label: 'Number of categories to list', type: 'number', min: 0, max: 20 },
  { key: 'columns', label: 'Link columns', type: 'list', itemName: 'column', titleKey: 'title', max: 6, fields: [
    { key: 'title', label: 'Heading', type: 'text', required: true },
    { key: 'links', label: 'Links', type: 'list', itemName: 'link', titleKey: 'label', fields: [
      { key: 'label', label: 'Text', type: 'text', required: true },
      link('to', 'Link', LINK_HINT),
    ] },
  ] },
  { key: 'copyright', label: 'Copyright line', type: 'text', hint: '{year} is replaced with the current year.' },
  { key: 'tagline', label: 'Tagline', type: 'text' },
  { key: 'instagramUrl', label: 'Instagram link', type: 'text', placeholder: 'https://www.instagram.com/…', hint: 'Leave empty to hide the Instagram icon.' },
  { key: 'facebookUrl', label: 'Facebook link', type: 'text', placeholder: 'https://www.facebook.com/…', hint: 'Leave empty to hide the Facebook icon.' },
];

const faqSchema: Schema = [
  { key: 'items', label: 'Questions', type: 'list', itemName: 'question', titleKey: 'q', fields: [
    { key: 'q', label: 'Question', type: 'text', required: true },
    { key: 'a', label: 'Answer', type: 'textarea', rows: 3, required: true },
  ] },
];

const aboutSchema: Schema = [
  { key: 'title', label: 'Page title', type: 'text', required: true },
  { key: 'heroImage', label: 'Top photo', type: 'image' },
  { key: 'heroAlt', label: 'Describe the photo', type: 'text' },
  { key: 'blocks', label: 'Page sections', type: 'blocks', itemName: 'section', kinds: {
    text: { label: 'Text', fields: [
      { key: 'heading', label: 'Heading (optional)', type: 'text' },
      { key: 'body', label: 'Text', type: 'textarea', rows: 5, hint: 'Leave an empty line between paragraphs.' },
    ] },
    gallery: { label: 'Photo row', fields: [images('images', 'Photos')] },
    photo: { label: 'Wide photo', fields: [
      { key: 'image', label: 'Photo', type: 'image', required: true },
      { key: 'alt', label: 'Describe the photo', type: 'text', hint: 'Read aloud to blind visitors and shown if the photo fails to load.' },
    ] },
  } },
];

const contactSchema: Schema = [
  { key: 'title', label: 'Page title', type: 'text', required: true },
  { key: 'formTitle', label: 'Form heading', type: 'text' },
  { key: 'sideTitle', label: 'Side panel heading', type: 'text' },
  { key: 'replyNote', label: 'Reply promise', type: 'text', hint: 'Shown after someone sends a message.' },
];

const policiesSchema: Schema = [
  { key: 'items', label: 'Policy pages', type: 'list', itemName: 'policy', titleKey: 'title',
    hint: 'Each policy gets its own page at /policies/<web address>.', fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Web address', type: 'text', required: true, max: 60, placeholder: 'returns' },
      { key: 'sections', label: 'Sections', type: 'list', itemName: 'section', titleKey: 'heading', fields: [
        { key: 'heading', label: 'Heading', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'textarea', rows: 4 },
      ] },
    ] },
];

export const contentSchemas: Record<ContentKey, Schema> = {
  settings: settingsSchema,
  header: headerSchema,
  footer: footerSchema,
  home: homeSchema,
  faq: faqSchema,
  about: aboutSchema,
  contact: contactSchema,
  policies: policiesSchema,
};
