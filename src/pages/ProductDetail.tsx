import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Star } from 'lucide-react';
import { getProduct, getProducts } from '../api/catalog';
import { useAsync } from '../hooks';
import { useCart, useQtyInCart } from '../context/CartContext';
import { money, priceRange } from '../utils/format';
import { Placeholder } from '../components/Placeholder';
import { Stepper } from '../components/Stepper';
import { badgeClass } from '../components/ProductCard';
import { ProductRow } from '../components/ProductRow';
import { useToast } from '../components/Toast';

export function ProductDetail() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { data: product, loading } = useAsync(() => getProduct(slug), [slug]);
  const { data: related = [] } = useAsync(
    () => (product ? getProducts({ category: product.categoryId }) : Promise.resolve([])),
    [product?.id],
  );
  const [variantId, setVariantId] = useState('');
  const { setQty, setDrawerOpen } = useCart();
  const toast = useToast();
  const variant = product?.variants.find((v) => v.id === variantId);
  const qty = useQtyInCart(product?.id ?? '', variantId || '__none__');

  if (loading) return <p className="muted">Loading…</p>;
  if (!product) {
    return (
      <div className="empty">
        <div className="big">🥲</div>
        <p>We couldn’t find that product.</p>
        <Link to="/shop" className="btn btn-outline" style={{ marginTop: 16 }}>Back to shop</Link>
      </div>
    );
  }

  const dist = [5, 4, 3, 2, 1].map((s) => ({
    s,
    pct: product.reviews.length ? Math.round((product.reviews.filter((r) => r.rating === s).length / product.reviews.length) * 100) : 0,
  }));

  return (
    <>
      <button className="back btn-ghost btn" style={{ padding: 0, color: 'var(--color-text)' }} onClick={() => navigate(-1)}>
        <ChevronLeft size={20} /> {product.name}
      </button>
      <div className="pd">
        <div>
          <div className="pd-media">
            {product.badge && <span className={`badge ${badgeClass(product.badge)}`}>{product.badge}</span>}
            <Placeholder emoji={product.emoji} categoryId={product.categoryId} />
          </div>
          <div className="pd-section pd-desc">
            <h2 style={{ color: 'var(--color-text)' }}>Description</h2>
            {product.description.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="pd-section">
            <h2>What customers say</h2>
            {product.reviews.length ? (
              <>
                <div className="rating-summary">
                  <div>
                    <div className="rating-big">{product.rating?.toFixed(1)}</div>
                    <div className="stars"><Star size={16} /><Star size={16} /><Star size={16} /><Star size={16} /><Star size={16} /></div>
                    <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{product.reviews.length} reviews</div>
                  </div>
                  <div className="bars">
                    {dist.map(({ s, pct }) => (
                      <div className="bar-row" key={s}>
                        <span>{s} stars</span>
                        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                        <span>{pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
                {product.reviews.map((r) => (
                  <div className="review" key={r.id}>
                    <div className="review-head">
                      <span>{new Date(r.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span className="stars"><Star size={12} /> ({r.rating.toFixed(1)})</span>
                    </div>
                    <strong>{r.author}</strong>
                    <p>{r.comment}</p>
                  </div>
                ))}
              </>
            ) : (
              <p className="muted">No reviews yet.</p>
            )}
          </div>
        </div>
        <div className="pd-buy">
          <h1>{product.name}</h1>
          <div className="pd-price">{variant ? money(variant.price) : priceRange(product.variants.map((v) => v.price))}</div>
          {product.inStock ? (
            <>
              <div className="field">
                <label htmlFor="variant">Pick a size ({product.variants.length} options available)</label>
                <select id="variant" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                  <option value="">Select option</option>
                  {product.variants.map((v) => (
                    <option key={v.id} value={v.id}>{v.label} · {money(v.price)}</option>
                  ))}
                </select>
              </div>
              <Stepper
                value={qty}
                disabled={!variant}
                onChange={(n) => {
                  if (!variant) return;
                  setQty(product.id, variant.id, n);
                  if (n > qty) toast(`Cart updated: ${product.name} (${variant.label}) × ${n}`);
                }}
              />
              {!variant && <p className="note" style={{ marginTop: 8 }}>Choose a size to add it to your cart.</p>}
              {qty > 0 && (
                <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 16 }} onClick={() => setDrawerOpen(true)}>
                  View cart
                </button>
              )}
            </>
          ) : (
            <p className="error">Currently out of stock. Check back soon.</p>
          )}
        </div>
      </div>
      <ProductRow title="You may also like" products={related.filter((p) => p.id !== product.id)} viewAll={`/shop?category=${product.categoryId}`} />
    </>
  );
}
