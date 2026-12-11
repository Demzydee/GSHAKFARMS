import type { IconName } from './ui/icons';
// Domain types shared by the UI and the API layer.
// Keep these in sync with the backend's response shapes.

export type Badge = 'In Season' | 'Off Season' | 'New' | 'Bestseller';

export interface Category {
  id: string;
  name: string;
  blurb: string;
  icon: IconName;
  /** Optional photo stem (400w/800w webp under public/images) */
  image?: string;
  /** Token name for the card tint, see theme/tokens.css (--tint-*) */
  tint: string;
}

export interface Variant {
  id: string;
  label: string; // e.g. "1 kg", "25 kg bag"
  price: number; // in Naira (kobo-free for now)
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string; // ISO
  comment: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  description: string;
  icon: IconName;
  /** Optional photo: stem under public/images exported at 400w and 800w (see utils/img.ts). */
  image?: string;
  badge?: Badge;
  rating?: number;
  reviews: Review[];
  variants: Variant[];
  tags: string[]; // used for home-page collections, e.g. "bulk", "fresh", "restock"
  inStock: boolean;
}

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export type DeliveryWindow = 'early' | 'midday' | 'evening';

export interface CheckoutPayload {
  customer: { fullName: string; email: string; phone: string };
  address: { street: string; city: string; state: string; notes?: string };
  deliveryDate: string;
  deliveryWindow: DeliveryWindow;
  paymentMethod: 'card' | 'transfer' | 'pay_on_delivery';
  couponCode?: string;
  lines: CartLine[];
}

export interface Order {
  id: string;
  createdAt: string;
  total: number;
  status: 'pending' | 'confirmed';
  payload: CheckoutPayload;
}
