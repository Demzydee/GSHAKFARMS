import { ShoppingBasket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { money } from '../utils/format';
import { CartLines } from '../components/CartDrawer';
import { FreeDelivery } from '../components/FreeDelivery';
import { Breadcrumbs } from '../components/Breadcrumbs';

export function Cart() {
  const { resolved, subtotal, count, clear, ready } = useCart();
  if (!ready) return <p className="muted">Loading your cart…</p>;
  if (!resolved.length) {
    return (
      <div className="empty">
        <div className="empty-icon"><ShoppingBasket size={34} strokeWidth={1.6} /></div>
        <h3>Your cart is empty</h3>
        <p>Fresh produce and farm supplies are a click away.</p>
        <Link to="/shop" className="btn btn-primary mt-4">Start shopping</Link>
      </div>
    );
  }
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />
      <h1 className="page-title">Your cart</h1>
      <div className="two-col">
        <div className="card">
          <div className="row-between">
            <h2>{count} items</h2>
            <button className="link" onClick={clear}>Clear cart</button>
          </div>
          <CartLines />
        </div>
        <div className="card summary">
          <h2>Order summary</h2>
          <FreeDelivery subtotal={subtotal} />
          <div className="sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="sum-row muted"><span>Delivery</span><span>Calculated at checkout</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(subtotal)}</span></div>
          <Link to="/checkout" className="btn btn-primary btn-lg btn-block">Proceed to checkout</Link>
          <Link to="/shop" className="btn btn-ghost">Continue shopping</Link>
        </div>
      </div>
    </>
  );
}
