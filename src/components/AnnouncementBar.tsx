import { useState } from 'react';
import { Copy, X } from 'lucide-react';
import { toast } from 'sonner';

export const WELCOME_CODE = 'GSHAKFIRST';

export function AnnouncementBar() {
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('gshak.announce') === 'off');
  if (hidden) return null;
  return (
    <div className="announce">
      <div className="container">
        <p>First order? Get 5% off with code</p>
        <div className="coupon">
          <span>{WELCOME_CODE}</span>
          <button onClick={() => navigator.clipboard?.writeText(WELCOME_CODE).then(() => toast.success('Code copied', { description: 'Paste it at checkout.' }))}>
            <Copy size={14} /> Copy
          </button>
        </div>
        <button
          className="announce-close"
          aria-label="Dismiss"
          onClick={() => {
            sessionStorage.setItem('gshak.announce', 'off');
            setHidden(true);
          }}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
