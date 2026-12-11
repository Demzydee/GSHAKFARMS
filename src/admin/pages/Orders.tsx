import { useState } from 'react';
import { toast } from 'sonner';
import type { Order, OrderStatus } from '../../types';
import { money } from '../../utils/format';
import { api, useOrders, useSave } from '../api';
import { Loading, PageHead, when } from './common';

const STATUSES: { id: OrderStatus; label: string }[] = [
  { id: 'pending', label: 'New' }, { id: 'confirmed', label: 'Confirmed' }, { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' }, { id: 'cancelled', label: 'Cancelled' },
];
const PAY = { card: 'Card', transfer: 'Bank transfer', pay_on_delivery: 'Pay on delivery' } as const;

export function Orders() {
  const { data = [], isPending } = useOrders();
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [open, setOpen] = useState<string>();
  const setStatus = useSave((v: { id: string; status: OrderStatus }) => api(`/orders/${v.id}`, { method: 'PATCH', json: { status: v.status } }), ['admin', 'orders']);
  const list = data.filter((o) => !filter || o.status === filter);
  return (
    <>
      <PageHead title="Orders" intro="Orders placed on the website. Prices were checked by the server when the order was placed." />
      <div className="ad-toolbar">
        <select className="input" value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | '')} aria-label="Show">
          <option value="">All orders ({data.length})</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label} ({data.filter((o) => o.status === s.id).length})</option>)}
        </select>
      </div>
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Delivery</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((o) => (
                <OrderRow key={o.id} o={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? undefined : o.id)}
                  onStatus={(status) => setStatus.mutate({ id: o.id, status }, { onSuccess: () => toast.success(`Order ${o.id} updated`), onError: (e) => toast.error(e.message) })} />
              ))}
              {!list.length && <tr><td colSpan={5} className="muted">No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function OrderRow({ o, open, onToggle, onStatus }: { o: Order; open: boolean; onToggle: () => void; onStatus: (s: OrderStatus) => void }) {
  const p = o.payload;
  return (
    <>
      <tr>
        <td><button className="ad-prod" onClick={onToggle} aria-expanded={open}><span><strong>{o.id}</strong><span className="muted text-sm">{when(o.createdAt)}</span></span></button></td>
        <td><span className="ad-stack"><span>{p.customer.fullName}</span><span className="muted text-sm">{p.customer.phone}</span></span></td>
        <td className="text-sm">{p.deliveryDate} · {p.deliveryWindow}<br /><span className="muted">{p.address.city}</span></td>
        <td className="nowrap">{money(o.total)}</td>
        <td>
          <select className="input input-sm" value={o.status} onChange={(e) => onStatus(e.target.value as OrderStatus)} aria-label={`Status of ${o.id}`}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </td>
      </tr>
      {open && (
        <tr className="ad-detail-row">
          <td colSpan={5}>
            <div className="ad-order">
              <div>
                <h3>Items</h3>
                <ul>{p.lines.map((l, i) => <li key={i}>{l.quantity} × {l.name ?? l.productId} <span className="muted">({l.size ?? l.variantId})</span>{l.price != null && <> · {money(l.price * l.quantity)}</>}</li>)}</ul>
                <p className="text-sm">Subtotal {money(o.subtotal ?? 0)}{o.discount ? ` · discount −${money(o.discount)} (${p.couponCode})` : ''} · delivery {money(o.deliveryFee ?? 0)}</p>
              </div>
              <div>
                <h3>Customer</h3>
                <p>{p.customer.fullName}<br /><a className="link" href={`mailto:${p.customer.email}`}>{p.customer.email}</a><br /><a className="link" href={`tel:${p.customer.phone}`}>{p.customer.phone}</a></p>
                <h3>Address</h3>
                <p>{p.address.street}, {p.address.city}, {p.address.state}{p.address.notes && <><br /><span className="muted">{p.address.notes}</span></>}</p>
                <p className="text-sm">Payment: {PAY[p.paymentMethod]}</p>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
