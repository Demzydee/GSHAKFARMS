const ngn = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });
export const money = (n: number) => ngn.format(n);

/** The "was" price to show crossed out next to a variant's price, if it is on sale. */
export function wasPrice(v: { price: number; compareAt?: number }) {
  return v.compareAt && v.compareAt > v.price ? money(v.compareAt) : null;
}

export function priceRange(prices: number[]) {
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? money(min) : `${money(min)} – ${money(max)}`;
}
