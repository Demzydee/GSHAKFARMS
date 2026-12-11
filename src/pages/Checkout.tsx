import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { placeOrder } from '../api/orders';
import { money } from '../utils/format';
import type { CheckoutPayload, DeliveryWindow } from '../types';
import { WELCOME_CODE } from '../components/AnnouncementBar';
import { FREE_DELIVERY_THRESHOLD, FreeDelivery } from '../components/FreeDelivery';

// Display-only pricing rules. The backend must be the source of truth for fees and discounts.
const WINDOWS: { id: DeliveryWindow; label: string; time: string; fee: number }[] = [
  { id: 'early', label: 'Early', time: '7am – 10am', fee: 1500 },
  { id: 'midday', label: 'Midday', time: '11am – 3pm', fee: 2000 },
  { id: 'evening', label: 'Evening', time: '4pm – 7pm', fee: 2500 },
];
const PAYMENTS: { id: CheckoutPayload['paymentMethod']; label: string; hint: string }[] = [
  { id: 'card', label: 'Card', hint: 'Pay online (gateway to be connected)' },
  { id: 'transfer', label: 'Bank transfer', hint: 'Account details sent after ordering' },
  { id: 'pay_on_delivery', label: 'Pay on delivery', hint: 'Cash or POS at your door' },
];

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function Checkout() {
  const { resolved, lines, subtotal, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.name ?? '', email: user?.email ?? '', phone: '',
    street: '', city: localStorage.getItem('gshak.city') ?? 'Lagos', state: '', notes: '',
  });
  const [deliveryDate, setDeliveryDate] = useState(tomorrow());
  const [deliveryWindow, setWindow] = useState<DeliveryWindow>('early');
  const [paymentMethod, setPayment] = useState<CheckoutPayload['paymentMethod']>('card');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<string>();
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!resolved.length) {
    return (
      <div className="empty">
        <div className="big">🧺</div>
        <p>Your cart is empty, so there’s nothing to check out yet.</p>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: 16 }}>Go to shop</Link>
      </div>
    );
  }

  const freeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const fee = freeDelivery ? 0 : WINDOWS.find((w) => w.id === deliveryWindow)!.fee;
  const discount = coupon ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal - discount + fee;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const applyCoupon = () => {
    if (couponInput.trim().toUpperCase() === WELCOME_CODE) {
      setCoupon(WELCOME_CODE);
      setCouponError('');
    } else {
      setCoupon(undefined);
      setCouponError('That code isn’t valid.');
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const order = await placeOrder(
        {
          customer: { fullName: form.fullName, email: form.email, phone: form.phone },
          address: { street: form.street, city: form.city, state: form.state, notes: form.notes || undefined },
          deliveryDate, deliveryWindow, paymentMethod, couponCode: coupon, lines,
        },
        total,
      );
      clear();
      navigate(`/order/${order.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="page-title">Checkout</h1>
      <form className="two-col" onSubmit={submit}>
        <div>
          <div className="card">
            <h2>Contact details</h2>
            <div className="form-grid">
              <div className="field full"><label>Full name</label><input required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></div>
              <div className="field"><label>Email</label><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></div>
              <div className="field"><label>Phone</label><input required type="tel" placeholder="080…" value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
            </div>
          </div>
          <div className="card">
            <h2>Delivery address</h2>
            <div className="form-grid">
              <div className="field full"><label>Street address</label><input required value={form.street} onChange={set('street')} autoComplete="street-address" /></div>
              <div className="field"><label>City</label><input required value={form.city} onChange={set('city')} autoComplete="address-level2" /></div>
              <div className="field"><label>State</label><input required value={form.state} onChange={set('state')} autoComplete="address-level1" /></div>
              <div className="field full"><label>Delivery notes (optional)</label><textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="Landmark, gate code, farm entrance…" /></div>
            </div>
          </div>
          <div className="card">
            <h2>Delivery slot</h2>
            <div className="field" style={{ maxWidth: 240, marginBottom: 16 }}>
              <label>Delivery date</label>
              <input type="date" required min={tomorrow()} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
            </div>
            <div className="choice-grid">
              {WINDOWS.map((w) => (
                <label key={w.id} className={`choice ${deliveryWindow === w.id ? 'on' : ''}`}>
                  <input type="radio" name="window" checked={deliveryWindow === w.id} onChange={() => setWindow(w.id)} />
                  <strong>{w.label}</strong>
                  <span className="muted">{w.time}</span>
                  <span>{money(w.fee)}{w.id === 'early' && <span className="success"> · cheapest</span>}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="card">
            <h2>Payment</h2>
            <div className="choice-grid">
              {PAYMENTS.map((p) => (
                <label key={p.id} className={`choice ${paymentMethod === p.id ? 'on' : ''}`}>
                  <input type="radio" name="payment" checked={paymentMethod === p.id} onChange={() => setPayment(p.id)} />
                  <strong>{p.label}</strong>
                  <span className="muted">{p.hint}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="card summary">
          <h2 style={{ margin: 0 }}>Order summary</h2>
          <FreeDelivery subtotal={subtotal} />
          {resolved.map((l) => (
            <div className="sum-row" key={l.variantId}>
              <span>{l.quantity} × {l.product.name} <span className="muted">({l.variant.label})</span></span>
              <span>{money(l.lineTotal)}</span>
            </div>
          ))}
          <hr style={{ border: 0, borderTop: '1px solid var(--color-border)', width: '100%' }} />
          <div className="coupon-row">
            <input placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
            <button type="button" className="btn btn-outline" onClick={applyCoupon}>Apply</button>
          </div>
          {couponError && <span className="error">{couponError}</span>}
          {coupon && <span className="success" style={{ fontSize: 'var(--fs-sm)' }}>{coupon} applied: 5% off</span>}
          <div className="sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          {discount > 0 && <div className="sum-row success"><span>Discount</span><span>−{money(discount)}</span></div>}
          <div className="sum-row"><span>Delivery</span><span>{freeDelivery ? <span className="success">Free</span> : money(fee)}</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(total)}</span></div>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Placing order…' : `Place order · ${money(total)}`}
          </button>
          <p className="note">Demo mode: no payment is taken. Orders are saved in this browser until the backend is connected.</p>
        </div>
      </form>
    </>
  );
}
