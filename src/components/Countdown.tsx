import { useEffect, useState } from 'react';

/** Counts down to `to`. */
export function Countdown({ to }: { to: Date }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, to.getTime() - now);
  const parts = [
    [Math.floor(ms / 86400000), 'Days'],
    [Math.floor(ms / 3600000) % 24, 'Hrs'],
    [Math.floor(ms / 60000) % 60, 'Min'],
    [Math.floor(ms / 1000) % 60, 'Sec'],
  ] as const;
  return (
    <div className="countdown" role="timer">
      {parts.map(([n, l]) => (
        <div key={l}><strong>{String(n).padStart(2, '0')}</strong><span>{l}</span></div>
      ))}
    </div>
  );
}

/** Next Sunday 23:59 local time: end of the weekly deal. */
export function endOfWeek() {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  d.setHours(23, 59, 59, 0);
  return d;
}
