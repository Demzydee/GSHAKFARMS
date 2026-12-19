// Shapes of the editable site content. The admin panel edits these, the server stores them as JSON,
// and the storefront renders them. Field-by-field rules live in ./editors.ts.
import type { IconName } from '../ui/icons';

export interface NavLink { label: string; to: string }

export interface Settings {
  storeName: string;
  announcement: { enabled: boolean; text: string; code: string };
  contact: { phone: string; whatsapp: string; email: string; address: string; hours: string };
  cities: string[];
  delivery: { freeThreshold: number; windows: { label: string; time: string; fee: number }[] };
  /** Which payment methods checkout offers, and the account shoppers pay into by bank transfer. */
  payments: PaymentSettings;
}

export interface PaymentSettings {
  /** Card, bank and USSD payments through Paystack. Only offered when the server has Paystack keys. */
  card: boolean;
  transfer: boolean;
  payOnDelivery: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export interface HeaderContent {
  searchPlaceholder: string;
  links: { label: string; to: string; icon: IconName | ''; badge: string }[];
}

export interface FooterContent {
  blurb: string;
  shopColumnTitle: string;
  shopColumnCount: number;
  columns: { title: string; links: NavLink[] }[];
  copyright: string;
  tagline: string;
  instagramUrl?: string;
  facebookUrl?: string;
}

export type SlideStyle = 'maroon' | 'maroon-coral' | 'coral' | 'red' | 'green';
export interface Slide {
  title: string;
  kicker: string;
  cta: string;
  to: string;
  style: SlideStyle;
  photo: string;
  photoAlt: string;
}

interface Block<K extends string> { id: string; kind: K; enabled: boolean }
export type HomeSection =
  | (Block<'categories'> & { title: string; /** Rows of subcategory buttons under the cards. Off when missing. */ showSubcategories?: boolean })
  | (Block<'productGrid'> & { title: string; count: number })
  | (Block<'collection'> & { title: string; subtitle: string; tag: string; categories: string[]; isNew: boolean; showDeal: boolean })
  | (Block<'ourFarm'> & { eyebrow: string; title: string; body: string; bullets: string[]; ctaLabel: string; ctaLink: string;
      photos: { image: string; alt: string }[] })
  | (Block<'wholesale'> & { icon: IconName | ''; title: string; body: string; ctaLabel: string; ctaLink: string })
  | (Block<'valueProps'> & { items: { icon: IconName | ''; title: string; body: string; ctaLabel: string; ctaLink: string }[] })
  | (Block<'howItWorks'> & { title: string; subtitle: string; steps: { title: string; body: string; ctaLabel: string; ctaLink: string }[];
      primaryLabel: string; primaryLink: string; secondaryLabel: string; secondaryLink: string })
  | (Block<'faqPreview'> & { eyebrow: string; title: string; body: string; count: number })
  | (Block<'newsletter'> & { kicker: string; title: string; body: string; photo: string; successText: string })
  | (Block<'banner'> & { title: string; body: string; image: string; ctaLabel: string; ctaLink: string; tone: 'light' | 'dark' });

export interface HomeContent {
  slides: Slide[];
  deal: { title: string; subtitle: string; link: string; photos: { image: string; alt: string }[]; countdown: boolean };
  sections: HomeSection[];
}

export interface FaqContent { items: { q: string; a: string }[] }

export type AboutBlock =
  | (Block<'text'> & { heading: string; body: string })
  | (Block<'gallery'> & { images: { image: string; alt: string }[] })
  | (Block<'photo'> & { image: string; alt: string });
export interface AboutContent { title: string; heroImage: string; heroAlt: string; blocks: AboutBlock[] }

export interface ContactContent { title: string; formTitle: string; sideTitle: string; replyNote: string }

export interface Policy { slug: string; title: string; sections: { heading: string; body: string }[] }
export interface PoliciesContent { items: Policy[] }

export interface SiteContent {
  settings: Settings;
  header: HeaderContent;
  footer: FooterContent;
  home: HomeContent;
  faq: FaqContent;
  about: AboutContent;
  contact: ContactContent;
  policies: PoliciesContent;
}
export type ContentKey = keyof SiteContent;

export interface Coupon {
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  startsAt: string;
  endsAt: string;
  maxUses: number;
  active: boolean;
  uses?: number;
}
