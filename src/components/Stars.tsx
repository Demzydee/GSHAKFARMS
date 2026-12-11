import { Star } from 'lucide-react';
export function Stars({ rating, size = 14 }: { rating?: number; size?: number }) {
  if (rating == null) return null;
  return (
    <span className="stars">
      <Star size={size} /> ({rating.toFixed(1)})
    </span>
  );
}
