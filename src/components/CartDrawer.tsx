import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { money } from '../utils/format';
import { Placeholder } from './Placeholder';
import { Stepper } from './Stepper';

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { resolved, setQty, remove } = useCart();
  return (
    <>
      {resolved.map((l) => (
        <div className="cart-line" key={l.variantId}>
          <Placeholder emoji={l.product.emoji} categoryId={l.product.categoryId} className="thumb" />
          <div>
            <h4><Link to={`/products/${l.product.slug}`} onClick={onNavigate}>{l.product.name}</Link></h4>
            <div className="variant">{l.variant.label} · {money(l.variant.price)}</div>
            <div style={{ marginTop: 8 }}>
              <Stepper small value={l.quantity} min={1} onChange={(n) => setQty(l.productId, l.variantId, n)} />
            </div>
          </div>
          <div className="line-right">
            <strong>{money(l.lineTotal)}</strong>
            <button className="remove" onClick={() => remove(l.productId, l.variantId)}><Trash2 size={14} /> Remove</button>
          </div>
        </div>
      ))}
    </>
  );
}

export function CartDrawer() {
  const { drawerOpen, setDrawerOpen, resolved, subtotal, count } = useCart();
  const navigate = useNavigate();
  const close = () => setDrawerOpen(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!drawerOpen) return null;
  return (
    <>
      <div className="overlay" onClick={close} />
      <aside className="drawer" role="dialog" aria-label="Shopping cart">
        <div className="drawer-head">
          <h2>Your cart ({count})</h2>
          <button className="icon-btn" onClick={close} aria-label="Close cart"><X size={18} /></button>
        </div>
        <div className="drawer-body">
          {resolved.length ? (
            <CartLines onNavigate={close} />
          ) : (
            <div className="empty">
              <div className="big">🧺</div>
              <p>Your cart is empty.</p>
              <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={() => { close(); navigate('/shop'); }}>Start shopping</button>
            </div>
          )}
        </div>
        {resolved.length > 0 && (
          <div className="drawer-foot">
            <div className="sum-row total"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <p className="note">Delivery fee and discounts are calculated at checkout.</p>
            <button className="btn btn-primary btn-lg btn-block" onClick={() => { close(); navigate('/checkout'); }}>Checkout</button>
            <button className="btn btn-ghost" onClick={() => { close(); navigate('/cart'); }}>View full cart</button>
          </div>
        )}
      </aside>
    </>
  );
}
