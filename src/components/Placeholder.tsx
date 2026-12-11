import { categories } from '../data/catalog';

// Placeholder product art: the product's emoji on a soft tint of its category colour.
// Swap for <img src={product.imageUrl}> once real photos exist.
export function Placeholder({ emoji, categoryId, className = '' }: { emoji: string; categoryId?: string; className?: string }) {
  const tint = categories.find((c) => c.id === categoryId)?.tint ?? 'slate';
  return (
    <div
      className={`ph ${className}`}
      style={{ background: `radial-gradient(circle at 50% 45%, #fff 0%, var(--tint-${tint}) 70%)` }}
      aria-hidden
    >
      <span>{emoji}</span>
    </div>
  );
}
