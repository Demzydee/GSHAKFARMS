// Placeholder product art. Swap for <img src={product.imageUrl}> once real photos exist.
export function Placeholder({ emoji, className = '', tint = 'var(--color-surface-muted)' }: { emoji: string; className?: string; tint?: string }) {
  return (
    <div className={`ph ${className}`} style={{ background: tint }} aria-hidden>
      <span>{emoji}</span>
    </div>
  );
}
