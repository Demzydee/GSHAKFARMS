import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { money } from '../utils/format';
import { CartLines } from '../components/CartDrawer';

export function Cart() {
  const { resolved, subtotal, count, clear } = useCart();
  if (!resolved.length) {
    return (
      <div className="empty">
        <div className="big">🧺</div>
        <p>Your cart is empty.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: 16 }}>Start shopping</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="page-title">Your cart</h1>
      <div className="two-col">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h2>{count} items</h2>
            <button className="link" onClick={clear}>Clear cart</button>
          </div>
          <CartLines />
        </div>
        <div className="card summary">
          <h2 style={{ margin: 0 }}>Order summary</h2>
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
