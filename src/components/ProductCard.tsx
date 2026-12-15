import { useState } from 'react';
import { Link } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { ChevronDown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '../types';
import { useCart, useQtyInCart } from '../context/CartContext';
import { money, priceRange, wasPrice } from '../utils/format';
import { Placeholder } from './Placeholder';
import { Stars } from './Stars';

export const badgeClass = (b: string) => b.toLowerCase().replace(/\s+/g, '-');

/** Adds to cart and shows a toast with a shortcut to the cart. */
export function useAddToCart() {
  const { add, setDrawerOpen } = useCart();
  return (product: Product, variantId: string, qty = 1) => {
    const v = product.variants.find((x) => x.id === variantId);
    add(product.id, variantId, qty);
    toast.success(`${product.name} added`, {
      description: v ? `${v.label} · ${money(v.price)}` : undefined,
      action: { label: 'View cart', onClick: () => setDrawerOpen(true) },
    });
  };
}

function VariantMenu({ product, onPick }: { product: Product; onPick: (id: string) => void }) {
  return (
    <Popover.Portal>
      <Popover.Content className="options-pop" sideOffset={6} align="start" collisionPadding={12}>
        <p className="options-title">Choose a size</p>
        {product.variants.map((v) => (
          <Popover.Close asChild key={v.id}>
            <button onClick={() => onPick(v.id)}>
              <span>{v.label}</span>
              <strong>{wasPrice(v) && <s className="was">{wasPrice(v)}</s>} {money(v.price)}</strong>
            </button>
          </Popover.Close>
        ))}
      </Popover.Content>
    </Popover.Portal>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const inCart = useQtyInCart(product.id);
  const [openFab, setOpenFab] = useState(false);
  const [openOpts, setOpenOpts] = useState(false);
  const single = product.variants.length === 1;
  const pick = (id: string) => addToCart(product, id);

  return (
    <article className="product-card">
      <div className="pc-media">
        {product.badge && <span className={`badge ${badgeClass(product.badge)}`}>{product.badge}</span>}
        {!single && product.variants.some((v) => wasPrice(v)) && <span className="sale-tag on-media">Sale</span>}
        <Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden>
          <Placeholder icon={product.icon} categoryId={product.categoryId} image={product.image} alt={product.name} />
        </Link>
        {product.inStock ? (
          <Popover.Root open={openFab && !single} onOpenChange={setOpenFab}>
            <Popover.Trigger asChild>
              <m.button
                className="add-fab"
                aria-label={inCart ? `${product.name}: ${inCart} in cart, add more` : `Add ${product.name} to cart`}
                whileTap={{ scale: 0.9 }}
                onClick={() => single && pick(product.variants[0].id)}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {inCart > 0 ? (
                    <m.span key={inCart} className="qty" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
                      {inCart}
                    </m.span>
                  ) : (
                    <m.span key="plus" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
                      <Plus size={26} />
                    </m.span>
                  )}
                </AnimatePresence>
              </m.button>
            </Popover.Trigger>
            <VariantMenu product={product} onPick={pick} />
          </Popover.Root>
        ) : (
          <div className="oos"><span>Out of stock</span></div>
        )}
      </div>
      <h3 className="pc-name"><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
      <div className="pc-price">
        {priceRange(product.variants.map((v) => v.price))}
        {single && wasPrice(product.variants[0]) && <s className="was">{wasPrice(product.variants[0])}</s>}
      </div>
      {product.inStock && !single ? (
        <Popover.Root open={openOpts} onOpenChange={setOpenOpts}>
          <Popover.Trigger className="options-trigger">
            {product.variants.length} sizes <ChevronDown size={14} />
          </Popover.Trigger>
          <VariantMenu product={product} onPick={pick} />
        </Popover.Root>
      ) : (
        <span className="options-trigger static">{product.variants[0].label}</span>
      )}
      <div className="pc-meta">
        <Stars rating={product.rating} />
        {product.reviews.length > 0 && <span>{product.reviews.length} {product.reviews.length === 1 ? "review" : "reviews"}</span>}
      </div>
    </article>
  );
}
