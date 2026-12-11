import { Link, useParams } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { useOrder } from '../api/queries';
import { money } from '../utils/format';

export function OrderSuccess() {
  const { id = '' } = useParams();
  const { data: order, isPending } = useOrder(id);
  if (isPending) return <p className="muted">Loading…</p>;
  return (
    <div className="card status-card">
      <CircleCheck size={56} className="success" />
      <h1>Thank you, your order is in!</h1>
      <p className="muted">Order <strong>{id}</strong></p>
      {order && (
        <p className="muted">
          {money(order.total)} · delivering {new Date(order.payload.deliveryDate).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })} ({order.payload.deliveryWindow})
          <br />to {order.payload.address.street}, {order.payload.address.city}
        </p>
      )}
      <p className="muted">We’ll send a confirmation to your email and call before delivery.</p>
      <Link to="/shop" className="btn btn-primary">Keep shopping</Link>
    </div>
  );
}
