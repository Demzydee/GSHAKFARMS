import { srcSet } from '../utils/img';
import { useCategories } from '../api/queries';
import { CatalogIcon, type IconName } from '../ui/icons';

// Product media: a real photo when the product has one, otherwise the product's icon on its category tint.
// Add a photo by setting `image` on the product (see the photos map in src/data/catalog.ts).
export function Placeholder({ icon, categoryId, className = '', image, alt = '', sizes = '(max-width: 720px) 50vw, 220px', eager }: {
  icon: IconName; categoryId?: string; className?: string; image?: string; alt?: string; sizes?: string; eager?: boolean;
}) {
  const { data: categories = [] } = useCategories();
  if (image) {
    return (
      <div className={`ph has-photo ${className}`}>
        <img {...srcSet(image, [400, 800])} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      </div>
    );
  }
  const tint = categories.find((c) => c.id === categoryId)?.tint ?? 'slate';
  return (
    <div className={`ph ph-icon ${className}`} style={{ ['--tint' as string]: `var(--tint-${tint})`, ['--tint-line' as string]: `var(--tint-${tint}-border)` }} aria-hidden>
      <span className="ph-badge"><CatalogIcon name={icon} size={48} strokeWidth={1.5} /></span>
    </div>
  );
}
