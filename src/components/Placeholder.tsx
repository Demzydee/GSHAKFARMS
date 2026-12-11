import { srcSet } from '../utils/img';
import { categories } from '../data/catalog';

// Placeholder product art: the product's emoji on a soft tint of its category colour.
// Swap for <img src={product.imageUrl}> once real photos exist.
export function Placeholder({ emoji, categoryId, className = '', image, alt = '', sizes = '(max-width: 720px) 50vw, 220px', eager }: {
  emoji: string; categoryId?: string; className?: string; image?: string; alt?: string; sizes?: string; eager?: boolean;
}) {
  if (image) {
    return (
      <div className={`ph has-photo ${className}`}>
        <img {...srcSet(image, [400, 800])} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      </div>
    );
  }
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
