export function CardSkeleton() {
  return (
    <div className="product-card" aria-hidden>
      <div className="skel pc-media" />
      <div className="skel line" style={{ width: '80%' }} />
      <div className="skel line" style={{ width: '50%' }} />
    </div>
  );
}

export function GridSkeleton({ n = 10 }: { n?: number }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: n }, (_, i) => <CardSkeleton key={i} />)}
    </div>
  );
}
