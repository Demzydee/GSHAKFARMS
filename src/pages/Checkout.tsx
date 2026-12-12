import { useEffect, useState, type FormEvent } from 'react';
import { Field } from '../ui';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBasket } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useContent, usePaymentMethods } from '../api/queries';
import { checkCoupon } from '../api/content';
import { deliveryFee, windowId } from '../content/pricing';
import { useAuth } from '../context/AuthContext';
import { placeOrder, startPayment } from '../api/orders';
import { money } from '../utils/format';
import type { CheckoutPayload, DeliveryWindow } from '../types';
import { FreeDelivery } from '../components/FreeDelivery';

// Prices shown here are for display. The server recomputes fees and discounts when the order is placed.
const PAYMENTS: { id: CheckoutPayload['paymentMethod']; label: string; hint: string }[] = [
  { id: 'card', label: 'Pay online', hint: 'Card, bank account, transfer or USSD, secured by Paystack' },
  { id: 'transfer', label: 'Bank transfer', hint: 'Our account details are shown after you order' },
  { id: 'pay_on_delivery', label: 'Pay on delivery', hint: 'Cash or POS at your door' },
];

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function Checkout() {
  const { resolved, subtotal, clear, ready } = useCart();
  const { user } = useAuth();
  const settings = useContent('settings');
  const WINDOWS = settings.delivery.windows.map((w) => ({ ...w, id: windowId(w.label) }));
  const cheapest = Math.min(...WINDOWS.map((w) => w.fee));
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.name ?? '', email: user?.email ?? '', phone: '',
    street: '', city: localStorage.getItem('gshak.city') ?? settings.cities[0] ?? '', state: '', notes: '',
  });
  const [deliveryDate, setDeliveryDate] = useState(tomorrow());
  const [deliveryWindow, setWindow] = useState<DeliveryWindow>(() => WINDOWS[0]?.id ?? '');
  const methods = usePaymentMethods();
  const offered = PAYMENTS.filter((p) => methods.data?.[p.id]);
  const [chosenPayment, setPayment] = useState<CheckoutPayload['paymentMethod']>();
  // Default to the first method on offer (card when Paystack is set up).
  const paymentMethod = chosenPayment && offered.some((p) => p.id === chosenPayment) ? chosenPayment : offered[0]?.id;
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; description: string; discount: number }>();
  const [checking, setChecking] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // Keep an applied code's discount in step with the cart.
  useEffect(() => {
    if (!coupon) return;
    checkCoupon(coupon.code, subtotal).then(setCoupon, (e: Error) => { setCoupon(undefined); setCouponError(e.message); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  if (!ready) return <p className="muted">Loading your cart…</p>;
  if (!resolved.length) {
    return (
      <div className="empty">
        <div className="empty-icon"><ShoppingBasket size={34} strokeWidth={1.6} /></div>
        <p>Your cart is empty, so there’s nothing to check out yet.</p>
        <Link to="/shop" className="btn btn-primary mt-4">Go to shop</Link>
      </div>
    );
  }

  const fee = deliveryFee(settings, deliveryWindow, subtotal) ?? 0;
  const freeDelivery = fee === 0 && settings.delivery.freeThreshold > 0 && subtotal >= settings.delivery.freeThreshold;
  // Re-check the discount against the current subtotal (the cart can change after the code was applied).
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = subtotal - discount + fee;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setChecking(true);
    try {
      setCoupon(await checkCoupon(couponInput.trim(), subtotal));
      setCouponError('');
    } catch (err) {
      setCoupon(undefined);
      setCouponError((err as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!paymentMethod) { setError('Choose a payment method.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const order = await placeOrder(
        {
          customer: { fullName: form.fullName, email: form.email, phone: form.phone },
          address: { street: form.street, city: form.city, state: form.state, notes: form.notes || undefined },
          deliveryDate, deliveryWindow, paymentMethod, couponCode: coupon?.code,
          lines: resolved.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
        },
        total,
      );
      clear();
      if (paymentMethod === 'card') {
        // Off to Paystack. If that can't start, the order page offers "Pay now" again.
        try {
          const { authorizationUrl } = await startPayment(order.id);
          window.location.assign(authorizationUrl);
          return;
        } catch { /* fall through to the order page */ }
      }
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
              <Field label="Full name" className="full"><input required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></Field>
              <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
              <Field label="Phone"><input required type="tel" placeholder="080…" value={form.phone} onChange={set('phone')} autoComplete="tel" /></Field>
            </div>
          </div>
          <div className="card">
            <h2>Delivery address</h2>
            <div className="form-grid">
              <Field label="Street address" className="full"><input required value={form.street} onChange={set('street')} autoComplete="street-address" /></Field>
              <Field label="City"><input required value={form.city} onChange={set('city')} autoComplete="address-level2" /></Field>
              <Field label="State"><input required value={form.state} onChange={set('state')} autoComplete="address-level1" /></Field>
              <Field label="Delivery notes (optional)" className="full"><textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="Landmark, gate code, farm entrance…" /></Field>
            </div>
          </div>
          <div className="card">
            <h2>Delivery slot</h2>
            <Field label="Delivery date" className="field-narrow">
              <input type="date" required min={tomorrow()} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
            </Field>
            <div className="choice-grid">
              {WINDOWS.map((w) => (
                <label key={w.id} className={`choice ${deliveryWindow === w.id ? 'on' : ''}`}>
                  <input type="radio" name="window" checked={deliveryWindow === w.id} onChange={() => setWindow(w.id)} />
                  <strong>{w.label}</strong>
                  <span className="muted">{w.time}</span>
                  <span>{money(w.fee)}{WINDOWS.length > 1 && w.fee === cheapest && <span className="success"> · cheapest</span>}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="card">
            <h2>Payment</h2>
            {methods.isPending && <p className="muted">Loading payment options…</p>}
            {methods.isError && <p className="error">Couldn’t load payment options. Please refresh the page.</p>}
            {methods.data && !offered.length && <p className="error">Online ordering is paused right now. Please contact us to order.</p>}
            <div className="choice-grid">
              {offered.map((p) => (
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
          <h2>Order summary</h2>
          <FreeDelivery subtotal={subtotal} />
          {resolved.map((l) => (
            <div className="sum-row" key={l.variantId}>
              <span>{l.quantity} × {l.product.name} <span className="muted">({l.variant.label})</span></span>
              <span>{money(l.lineTotal)}</span>
            </div>
          ))}
          <hr className="divider m-0" />
          <div className="coupon-row">
            <input placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
            <button type="button" className="btn btn-outline" onClick={applyCoupon} disabled={checking}>{checking ? 'Checking…' : 'Apply'}</button>
          </div>
          {couponError && <span className="error">{couponError}</span>}
          {coupon && <span className="success text-sm">{coupon.code} applied{coupon.description ? `: ${coupon.description}` : ''}</span>}
          <div className="sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          {discount > 0 && <div className="sum-row success"><span>Discount</span><span>−{money(discount)}</span></div>}
          <div className="sum-row"><span>Delivery</span><span>{freeDelivery ? <span className="success">Free</span> : money(fee)}</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(total)}</span></div>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-lg btn-block" disabled={submitting || !paymentMethod}>
            {submitting ? (paymentMethod === 'card' ? 'Opening Paystack…' : 'Placing order…') : paymentMethod === 'card' ? `Pay ${money(total)}` : `Place order · ${money(total)}`}
          </button>
          <p className="note">
            {paymentMethod === 'card'
              ? 'You’ll pay on Paystack’s secure page, then come straight back here. We never see your card details.'
              : 'We confirm every order by phone or email before delivery.'}
          </p>
        </div>
      </form>
    </>
  );
}
