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
  /** Set on subcategories: the id of the top-level category they sit under (e.g. "fresh-produce"). */
  parentId?: string;
  /** Admin only: false hides the category from the store. */
  visible?: boolean;
}

export interface Variant {
  id: string;
  label: string; // e.g. "1 kg", "25 kg bag"
  price: number; // in Naira (kobo-free for now)
  /** Optional "was" price shown crossed out when it is higher than price (a sale). */
  compareAt?: number;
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
  /** Extra photos shown on the product page after the main photo. */
  gallery?: { image: string; alt: string }[];
  badge?: Badge;
  rating?: number;
  reviews: Review[];
  variants: Variant[];
  tags: string[]; // used for home-page collections, e.g. "bulk", "fresh", "restock"
  inStock: boolean;
  /** Admin only: false hides the product from the store. */
  published?: boolean;
}

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

/** A delivery window's code: its name in lower case, e.g. "early" (see content/pricing.ts). */
export type DeliveryWindow = string;

export interface CheckoutPayload {
  customer: { fullName: string; email: string; phone: string };
  address: { street: string; city: string; state: string; notes?: string };
  deliveryDate: string;
  deliveryWindow: DeliveryWindow;
  paymentMethod: 'card' | 'transfer' | 'pay_on_delivery';
  couponCode?: string;
  lines: CartLine[];
}

export type OrderStatus = 'pending' | 'confirmed' | 'out_for_delivery' | 'delivered' | 'cancelled';

/** An order line as saved by the server, with the name, size and price at the time of ordering. */
export interface OrderLine extends CartLine { name?: string; size?: string; price?: number }

export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';

export interface OrderPayment {
  status: PaymentStatus;
  provider?: 'paystack' | 'manual';
  /** Paystack transaction reference of the latest attempt. */
  reference?: string;
  paidAt?: string;
  /** How the shopper paid on Paystack: card, bank, ussd, bank_transfer… */
  channel?: string;
  /** Who marked a transfer or pay-on-delivery order paid, for manual payments. */
  markedBy?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  /** Missing on orders placed before payments were added: treat those as unpaid. */
  payment?: OrderPayment;
  subtotal?: number;
  discount?: number;
  deliveryFee?: number;
  total: number;
  payload: Omit<CheckoutPayload, 'lines'> & { lines: OrderLine[] };
}
