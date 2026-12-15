import { photoCredits } from '../data/photoCredits';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarClock, Check, SearchX, ShieldCheck, Star, Truck, Wallet } from 'lucide-react';
import { useCategories, useProduct, useProducts } from '../api/queries';
import { useCart, useQtyInCart } from '../context/CartContext';
import { money, priceRange, wasPrice } from '../utils/format';
import { Placeholder } from '../components/Placeholder';
import { Stepper } from '../components/Stepper';
import { badgeClass, useAddToCart } from '../components/ProductCard';
import { ProductRow } from '../components/ProductRow';
import { Breadcrumbs } from '../components/Breadcrumbs';

export function ProductDetail() {
  const { slug = '' } = useParams();
  const { data: product, isPending } = useProduct(slug);
  const { data: related = [] } = useProducts({ category: product?.categoryId });
  const { data: categories = [] } = useCategories();
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const addToCart = useAddToCart();
  const { setDrawerOpen } = useCart();

  // Preselect the first size so the buy button is ready immediately.
  useEffect(() => {
    if (product) { setVariantId(product.variants[0].id); setQty(1); setPhoto(0); }
  }, [product]);

  const variant = product?.variants.find((v) => v.id === variantId);
  const inCart = useQtyInCart(product?.id ?? '', variantId || '__none__');

  if (isPending) return <div className="pd"><div className="skel pd-media" /><div className="skel block" /></div>;
  if (!product) {
    return (
      <div className="empty">
        <div className="empty-icon"><SearchX size={34} strokeWidth={1.6} /></div>
        <h3>We couldn’t find that product</h3>
        <Link to="/shop" className="btn btn-outline mt-4">Back to shop</Link>
      </div>
    );
  }

  const cat = categories.find((c) => c.id === product.categoryId);
  const parentCat = cat?.parentId ? categories.find((c) => c.id === cat.parentId) : undefined;
  const photos = [...(product.image ? [{ image: product.image, alt: product.name }] : []), ...(product.gallery ?? [])];
  const shown = photos[photo] ?? photos[0];
  const dist = [5, 4, 3, 2, 1].map((s) => ({
    s,
    pct: product.reviews.length ? Math.round((product.reviews.filter((r) => r.rating === s).length / product.reviews.length) * 100) : 0,
  }));
  const add = () => variant && addToCart(product, variant.id, qty);

  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, ...(parentCat ? [{ label: parentCat.name, to: `/shop?category=${parentCat.id}` }] : []),
        { label: cat?.name ?? 'Shop', to: `/shop?category=${product.categoryId}` }, { label: product.name }]} />
      <div className="pd">
        <div>
          <div className="pd-media">
            {product.badge && <span className={`badge ${badgeClass(product.badge)}`}>{product.badge}</span>}
            <Placeholder icon={product.icon} categoryId={product.categoryId} image={shown?.image} alt={shown?.alt || product.name} sizes="(max-width: 1024px) 100vw, 640px" eager />
          </div>
          {photos.length > 1 && (
            <div className="pd-thumbs" role="list" aria-label="Product photos">
              {photos.map((ph, i) => (
                <button key={ph.image + i} type="button" role="listitem" className={i === photo ? 'on' : ''} aria-label={`Show photo ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)}>
                  <Placeholder icon={product.icon} categoryId={product.categoryId} image={ph.image} alt="" sizes="96px" />
                </button>
              ))}
            </div>
          )}
          {photoCredits[product.slug] && (
            <p className="photo-credit">Photo: <a href={photoCredits[product.slug].url} target="_blank" rel="noopener noreferrer">{photoCredits[product.slug].photographer} on Pexels</a></p>
          )}
        </div>
        <div className="pd-buy">
          <p className="eyebrow">{cat?.name}</p>
          <h1>{product.name}</h1>
          {product.rating != null && (
            <a href="#reviews" className="pd-rating"><Star size={16} /> {product.rating.toFixed(1)} · {product.reviews.length} {product.reviews.length === 1 ? "review" : "reviews"}</a>
          )}
          <div className="pd-price">
            {variant ? money(variant.price) : priceRange(product.variants.map((v) => v.price))}
            {variant && wasPrice(variant) && <s className="was">{wasPrice(variant)}</s>}
          </div>
          {product.inStock ? (
            <>
              <fieldset className="sizes">
                <legend>Size <span className="muted">({product.variants.length} options)</span></legend>
                <div className="size-grid">
                  {product.variants.map((v) => (
                    <label key={v.id} className={`size ${variantId === v.id ? 'on' : ''}`}>
                      <input type="radio" name="size" checked={variantId === v.id} onChange={() => setVariantId(v.id)} />
                      <span>{v.label}</span>
                      <strong>{wasPrice(v) && <s className="was">{wasPrice(v)}</s>} {money(v.price)}</strong>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="buy-row">
                <Stepper value={qty} min={1} onChange={setQty} />
                <button className="btn btn-primary btn-lg" onClick={add}>Add to cart · {variant ? money(variant.price * qty) : ''}</button>
              </div>
              {inCart > 0 && (
                <p className="in-cart"><Check size={16} /> {inCart} in your cart · <button className="link" onClick={() => setDrawerOpen(true)}>View cart</button></p>
              )}
            </>
          ) : (
            <p className="error">Currently out of stock. Check back soon.</p>
          )}
          <ul className="pd-perks">
            <li><Truck size={18} /> Free delivery on orders over {money(50000)}</li>
            <li><CalendarClock size={18} /> Choose your delivery day and time</li>
            <li><Wallet size={18} /> Instant refund if an item is unavailable</li>
            <li><ShieldCheck size={18} /> Quality checked before packing</li>
          </ul>
        </div>
      </div>

      <div className="pd-lower">
        <section className="pd-section pd-desc">
          <h2>Description</h2>
          {product.description.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
        </section>
        <section className="pd-section" id="reviews">
          <h2>What customers say</h2>
          {product.reviews.length ? (
            <>
              <div className="rating-summary">
                <div>
                  <div className="rating-big">{product.rating?.toFixed(1)}</div>
                  <div className="stars" aria-label={`${product.rating} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} />)}</div>
                  <div className="muted text-sm">{product.reviews.length} reviews</div>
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
        </section>
      </div>

      <ProductRow title="You may also like" products={related.filter((p) => p.id !== product.id)} viewAll={`/shop?category=${product.categoryId}`} />

      {product.inStock && variant && (
        <div className="sticky-buy" role="region" aria-label="Quick add">
          <div>
            <strong>{money(variant.price * qty)}</strong>
            <span className="muted">{variant.label} × {qty}</span>
          </div>
          <button className="btn btn-primary btn-lg" onClick={add}>Add to cart</button>
        </div>
      )}
    </>
  );
}
