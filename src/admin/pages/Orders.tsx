import { useState } from 'react';
import { toast } from 'sonner';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import { money } from '../../utils/format';
import { PAYMENT_METHOD } from '../../utils/orderLabels';
import { api, useOrders, useSave } from '../api';
import { Loading, PageHead, when } from './common';

const STATUSES: { id: OrderStatus; label: string }[] = [
  { id: 'pending', label: 'New' }, { id: 'confirmed', label: 'Confirmed' }, { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' }, { id: 'cancelled', label: 'Cancelled' },
];
const PAYMENTS: { id: PaymentStatus; label: string }[] = [
  { id: 'unpaid', label: 'Not paid' }, { id: 'paid', label: 'Paid' }, { id: 'failed', label: 'Failed' }, { id: 'refunded', label: 'Refunded' },
];
const payOf = (o: Order): PaymentStatus => o.payment?.status ?? 'unpaid';
type Change = { id: string; status?: OrderStatus; paymentStatus?: PaymentStatus };

export function Orders() {
  const { data = [], isPending } = useOrders();
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [payFilter, setPayFilter] = useState<PaymentStatus | ''>('');
  const [open, setOpen] = useState<string>();
  const change = useSave((v: Change) => api(`/orders/${v.id}`, { method: 'PATCH', json: v }), ['admin', 'orders']);
  const update = (v: Change) => change.mutate(v, { onSuccess: () => toast.success(`Order ${v.id} updated`), onError: (e) => toast.error(e.message) });
  const list = data.filter((o) => (!filter || o.status === filter) && (!payFilter || payOf(o) === payFilter));
  return (
    <>
      <PageHead title="Orders" intro="Orders placed on the website. Prices were checked by the server when the order was placed. Card payments through Paystack are marked Paid automatically; mark bank transfers and pay-on-delivery orders Paid yourself when the money arrives." />
      <div className="ad-toolbar">
        <select className="input" value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | '')} aria-label="Show orders with status">
          <option value="">All orders ({data.length})</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label} ({data.filter((o) => o.status === s.id).length})</option>)}
        </select>
        <select className="input" value={payFilter} onChange={(e) => setPayFilter(e.target.value as PaymentStatus | '')} aria-label="Show orders with payment">
          <option value="">Any payment</option>
          {PAYMENTS.map((s) => <option key={s.id} value={s.id}>{s.label} ({data.filter((o) => payOf(o) === s.id).length})</option>)}
        </select>
      </div>
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Delivery</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((o) => (
                <OrderRow key={o.id} o={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? undefined : o.id)} onChange={(v) => update({ id: o.id, ...v })} />
              ))}
              {!list.length && <tr><td colSpan={6} className="muted">{data.length ? 'No orders match these filters.' : 'No orders yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function OrderRow({ o, open, onToggle, onChange }: { o: Order; open: boolean; onToggle: () => void; onChange: (v: Omit<Change, 'id'>) => void }) {
  const p = o.payload;
  const pay = payOf(o);
  return (
    <>
      <tr>
        <td><button className="ad-prod" onClick={onToggle} aria-expanded={open}><span><strong>{o.id}</strong><span className="muted text-sm">{when(o.createdAt)}</span></span></button></td>
        <td><span className="ad-stack"><span>{p.customer.fullName}</span><span className="muted text-sm">{p.customer.phone}</span></span></td>
        <td className="text-sm">{p.deliveryDate} · {p.deliveryWindow}<br /><span className="muted">{p.address.city}</span></td>
        <td className="nowrap">{money(o.total)}</td>
        <td>
          <span className="ad-stack">
            <select className={`input input-sm pay-${pay}`} value={pay} onChange={(e) => onChange({ paymentStatus: e.target.value as PaymentStatus })} aria-label={`Payment of ${o.id}`}>
              {PAYMENTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <span className="muted text-sm">{PAYMENT_METHOD[p.paymentMethod]}</span>
          </span>
        </td>
        <td>
          <select className="input input-sm" value={o.status} onChange={(e) => onChange({ status: e.target.value as OrderStatus })} aria-label={`Status of ${o.id}`}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </td>
      </tr>
      {open && (
        <tr className="ad-detail-row">
          <td colSpan={6}>
            <div className="ad-order">
              <div>
                <h3>Items</h3>
                <ul>{p.lines.map((l, i) => <li key={i}>{l.quantity} × {l.name ?? l.productId} <span className="muted">({l.size ?? l.variantId})</span>{l.price != null && <> · {money(l.price * l.quantity)}</>}</li>)}</ul>
                <p className="text-sm">Subtotal {money(o.subtotal ?? 0)}{o.discount ? ` · discount −${money(o.discount)} (${p.couponCode})` : ''} · delivery {money(o.deliveryFee ?? 0)}</p>
                <h3>Payment</h3>
                <p className="text-sm">
                  {PAYMENT_METHOD[p.paymentMethod]} · {PAYMENTS.find((x) => x.id === pay)?.label}
                  {o.payment?.paidAt && <> on {when(o.payment.paidAt)}</>}
                  {o.payment?.channel && <> by {o.payment.channel.replace(/_/g, ' ')}</>}
                  {o.payment?.markedBy && <> (marked by {o.payment.markedBy})</>}
                  {o.payment?.reference && <><br /><span className="muted">Paystack reference {o.payment.reference}</span></>}
                </p>
              </div>
              <div>
                <h3>Customer</h3>
                <p>{p.customer.fullName}<br /><a className="link" href={`mailto:${p.customer.email}`}>{p.customer.email}</a><br /><a className="link" href={`tel:${p.customer.phone}`}>{p.customer.phone}</a></p>
                <h3>Address</h3>
                <p>{p.address.street}, {p.address.city}, {p.address.state}{p.address.notes && <><br /><span className="muted">{p.address.notes}</span></>}</p>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
