import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus } from 'lucide-react';
import type { Product } from '../types';
import { useCart, useQtyInCart } from '../context/CartContext';
import { money, priceRange } from '../utils/format';
import { Placeholder } from './Placeholder';
import { Stars } from './Stars';
import { useToast } from './Toast';

export const badgeClass = (b: string) => b.toLowerCase().replace(/\s+/g, '-');

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const toast = useToast();
  const inCart = useQtyInCart(product.id);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const single = product.variants.length === 1;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const addVariant = (variantId: string, label: string) => {
    add(product.id, variantId);
    setOpen(false);
    toast(`Added ${product.name} (${label}) to cart`);
  };

  return (
    <div className="product-card" ref={ref}>
      <div className="pc-media">
        {product.badge && <span className={`badge ${badgeClass(product.badge)}`}>{product.badge}</span>}
        <Link to={`/products/${product.slug}`}>
          <Placeholder emoji={product.emoji} categoryId={product.categoryId} />
        </Link>
        {product.inStock ? (
          <button
            className="add-fab"
            aria-label={`Add ${product.name} to cart`}
            onClick={() => (single ? addVariant(product.variants[0].id, product.variants[0].label) : setOpen((o) => !o))}
          >
            {inCart > 0 ? <span className="qty">{inCart}</span> : <Plus size={26} />}
          </button>
        ) : (
          <div className="oos">Out of stock</div>
        )}
      </div>
      <Link to={`/products/${product.slug}`} className="pc-name">{product.name}</Link>
      <div className="pc-price">{priceRange(product.variants.map((v) => v.price))}</div>
      <div className="options-btn">
        <button className="options-trigger" onClick={() => product.inStock && setOpen((o) => !o)}>
          Options: {product.variants.length} <ChevronDown size={14} />
        </button>
        {open && (
          <div className="options-pop" role="menu">
            {product.variants.map((v) => (
              <button key={v.id} role="menuitem" onClick={() => addVariant(v.id, v.label)}>
                <span>{v.label}</span>
                <strong>{money(v.price)}</strong>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="pc-meta">
        <Stars rating={product.rating} />
      </div>
    </div>
  );
}
