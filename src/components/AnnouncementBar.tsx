import { useState } from 'react';
import { Copy, X } from 'lucide-react';
import { toast } from 'sonner';
import { useContent } from '../api/queries';

export function AnnouncementBar() {
  const { announcement } = useContent('settings');
  const code = announcement.code;
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('gshak.announce') === 'off');
  if (hidden || !announcement.enabled || !(announcement.text || code)) return null;
  return (
    <div className="announce">
      <div className="container">
        <p>{announcement.text}</p>
        {code && <div className="coupon">
          <span>{code}</span>
          <button onClick={() => navigator.clipboard?.writeText(code).then(() => toast.success('Code copied', { description: 'Paste it at checkout.' }))}>
            <Copy size={14} /> Copy
          </button>
        </div>}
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
