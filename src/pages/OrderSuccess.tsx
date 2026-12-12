import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CircleAlert, CircleCheck, Clock, CreditCard } from 'lucide-react';
import { useContent, useOrder } from '../api/queries';
import { startPayment, verifyPayment } from '../api/orders';
import { money } from '../utils/format';
import { PAYMENT_METHOD } from '../utils/orderLabels';
import type { Order } from '../types';

/** Starts (or restarts) the Paystack payment for a card order and sends the shopper to Paystack's page. */
export function PayNowButton({ orderId, small, label = 'Pay now' }: { orderId: string; small?: boolean; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pay = async () => {
    setBusy(true);
    setError('');
    try {
      const { authorizationUrl } = await startPayment(orderId);
      window.location.assign(authorizationUrl);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <span className="pay-now">
      <button type="button" className={`btn btn-primary ${small ? 'btn-sm' : ''}`} onClick={pay} disabled={busy}>
        <CreditCard size={small ? 14 : 18} /> {busy ? 'Opening Paystack…' : label}
      </button>
      {error && <span className="error text-sm" role="alert">{error}</span>}
    </span>
  );
}

export function OrderSuccess() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const reference = params.get('reference') ?? params.get('trxref');
  const qc = useQueryClient();
  const { data: order, isPending, error } = useOrder(id);
  const [checking, setChecking] = useState(!!reference);
  const [checkError, setCheckError] = useState('');

  // Back from Paystack: ask the server to confirm the payment with Paystack, then tidy the address bar.
  useEffect(() => {
    if (!reference) return;
    verifyPayment(id, reference).then(
      (o) => { qc.setQueryData(['order', id], o); qc.invalidateQueries({ queryKey: ['my-orders'] }); },
      (e: Error) => setCheckError(e.message),
    ).finally(() => {
      setChecking(false);
      setParams({}, { replace: true });
    });
  }, [reference, id, qc, setParams]);

  if (isPending || checking) return <p className="muted" role="status">{checking ? 'Confirming your payment…' : 'Loading…'}</p>;
  if (error || !order) {
    return (
      <div className="card status-card">
        <CircleAlert size={48} className="error" />
        <h1>We couldn’t find that order</h1>
        <p className="muted">Check the order number in your email, or contact us and we’ll look it up.</p>
        <Link to="/shop" className="btn btn-primary">Keep shopping</Link>
      </div>
    );
  }
  return <OrderStatusCard order={order} checkError={checkError} />;
}

function OrderStatusCard({ order, checkError }: { order: Order; checkError: string }) {
  const settings = useContent('settings');
  const bank = settings.payments;
  const p = order.payload;
  const paid = order.payment?.status === 'paid';
  const awaitingCard = p.paymentMethod === 'card' && !paid && order.status !== 'cancelled';
  const failed = order.payment?.status === 'failed';

  return (
    <div className="card status-card">
      {paid || !awaitingCard ? <CircleCheck size={56} className="success" /> : failed ? <CircleAlert size={56} className="error" /> : <Clock size={56} className="muted" />}
      <h1>
        {paid ? 'Payment received, thank you!' : awaitingCard ? (failed ? 'Your payment didn’t go through' : 'Your order is waiting for payment') : 'Thank you, your order is in!'}
      </h1>
      <p className="muted">Order <strong>{order.id}</strong></p>
      <p className="muted">
        {money(order.total)} · {PAYMENT_METHOD[p.paymentMethod]}{paid && order.payment?.channel ? ` (${order.payment.channel.replace(/_/g, ' ')})` : ''}
        <br />Delivering {new Date(p.deliveryDate).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })} ({p.deliveryWindow})
        <br />to {p.address.street}, {p.address.city}
      </p>
      {checkError && <p className="error" role="alert">We couldn’t confirm the payment just now: {checkError} If you were charged, we’ll still see it, so there’s no need to pay again.</p>}
      {awaitingCard && (
        <>
          <p className="muted">{failed ? 'No money was taken. You can try again with another card, bank or USSD.' : 'Your order is saved. Pay securely with Paystack to confirm it.'}</p>
          <PayNowButton orderId={order.id} label={failed ? 'Try again' : `Pay ${money(order.total)} now`} />
        </>
      )}
      {p.paymentMethod === 'transfer' && !paid && (
        <div className="bank-box">
          <p><strong>Please pay {money(order.total)} by bank transfer</strong></p>
          {bank.accountNumber ? (
            <dl>
              <dt>Bank</dt><dd>{bank.bankName}</dd>
              <dt>Account name</dt><dd>{bank.accountName}</dd>
              <dt>Account number</dt><dd>{bank.accountNumber}</dd>
              <dt>Reference</dt><dd>{order.id}</dd>
            </dl>
          ) : <p className="muted">We’ll send our account details to {p.customer.email}.</p>}
          <p className="muted text-sm">We’ll confirm your order as soon as the money arrives.</p>
        </div>
      )}
      {!awaitingCard && <p className="muted">We’ll send a confirmation to {p.customer.email} and call before delivery.</p>}
      <Link to="/shop" className={`btn ${awaitingCard ? 'btn-outline' : 'btn-primary'}`}>Keep shopping</Link>
    </div>
  );
}
