import { Link, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { ShoppingBasket, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { money } from '../utils/format';
import { Placeholder } from './Placeholder';
import { Stepper } from './Stepper';
import { FreeDelivery } from './FreeDelivery';

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { resolved, setQty, remove } = useCart();
  return (
    <ul className="cart-lines">
      <AnimatePresence initial={false}>
        {resolved.map((l) => (
          <m.li
            className="cart-line"
            key={l.variantId}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0, x: 40 }}
            transition={{ duration: 0.25 }}
          >
            <Placeholder emoji={l.product.emoji} categoryId={l.product.categoryId} image={l.product.image} sizes="64px" className="thumb" />
            <div>
              <h4><Link to={`/products/${l.product.slug}`} onClick={onNavigate}>{l.product.name}</Link></h4>
              <div className="variant">{l.variant.label} · {money(l.variant.price)}</div>
              <div style={{ marginTop: 8 }}>
                <Stepper small value={l.quantity} min={1} onChange={(n) => setQty(l.productId, l.variantId, n)} />
              </div>
            </div>
            <div className="line-right">
              <strong>{money(l.lineTotal)}</strong>
              <button className="remove" onClick={() => remove(l.productId, l.variantId)} aria-label={`Remove ${l.product.name}`}>
                <Trash2 size={14} /> Remove
              </button>
            </div>
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

export function CartDrawer() {
  const { drawerOpen, setDrawerOpen, resolved, subtotal, count } = useCart();
  const navigate = useNavigate();
  const go = (to: string) => { setDrawerOpen(false); navigate(to); };

  return (
    <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
      <AnimatePresence>
        {drawerOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <m.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <m.aside
                className="drawer"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              >
                <div className="drawer-head">
                  <Dialog.Title>Your cart <span className="muted">({count})</span></Dialog.Title>
                  <Dialog.Close className="icon-btn" aria-label="Close cart"><X size={18} /></Dialog.Close>
                </div>
                {resolved.length > 0 && <div style={{ padding: '12px 20px 0' }}><FreeDelivery subtotal={subtotal} /></div>}
                <div className="drawer-body">
                  {resolved.length ? (
                    <CartLines onNavigate={() => setDrawerOpen(false)} />
                  ) : (
                    <div className="empty">
                      <div className="empty-icon"><ShoppingBasket size={36} /></div>
                      <h3>Your cart is empty</h3>
                      <p>Fresh produce and farm supplies are a click away.</p>
                      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => go('/shop')}>Start shopping</button>
                    </div>
                  )}
                </div>
                {resolved.length > 0 && (
                  <div className="drawer-foot">
                    <div className="sum-row total"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                    <p className="note">Delivery and discounts are calculated at checkout.</p>
                    <button className="btn btn-primary btn-lg btn-block" onClick={() => go('/checkout')}>Checkout · {money(subtotal)}</button>
                    <button className="btn btn-ghost" onClick={() => go('/cart')}>View full cart</button>
                  </div>
                )}
              </m.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
