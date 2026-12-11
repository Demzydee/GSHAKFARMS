import { PartyPopper, Truck } from 'lucide-react';
import { money } from '../utils/format';
import { useContent } from '../api/queries';

// Display only: the server recomputes delivery when the order is placed. The threshold is set in the admin panel.
export function FreeDelivery({ subtotal }: { subtotal: number }) {
  const FREE_DELIVERY_THRESHOLD = useContent('settings').delivery.freeThreshold;
  if (FREE_DELIVERY_THRESHOLD <= 0) return null;
  const left = FREE_DELIVERY_THRESHOLD - subtotal;
  const pct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  return (
    <div className="free-del">
      <p>
        <Truck size={16} aria-hidden />
        {left > 0 ? <>Add <strong>{money(left)}</strong> more for free delivery</> : <strong className="unlocked"><PartyPopper size={16} /> You’ve unlocked free delivery</strong>}
      </p>
      <div className="free-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
