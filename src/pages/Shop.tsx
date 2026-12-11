import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/catalog';
import { categories, collections } from '../data/catalog';
import { useAsync } from '../hooks';
import { ProductCard } from '../components/ProductCard';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function Shop() {
  const [params] = useSearchParams();
  const category = params.get('category') ?? undefined;
  const q = params.get('q') ?? undefined;
  const tag = params.get('tag') ?? undefined;
  const [sort, setSort] = useState<Sort>('featured');
  const { data = [], loading } = useAsync(() => getProducts({ category, q, tag }), [category, q, tag]);

  const sorted = useMemo(() => {
    const min = (p: (typeof data)[number]) => Math.min(...p.variants.map((v) => v.price));
    const list = [...data];
    if (sort === 'price-asc') list.sort((a, b) => min(a) - min(b));
    if (sort === 'price-desc') list.sort((a, b) => min(b) - min(a));
    if (sort === 'rating') list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return list;
  }, [data, sort]);

  const heading = q ? `Results for “${q}”` : tag ? collections.find((c) => c.tag === tag)?.title : categories.find((c) => c.id === category)?.name;

  return (
    <>
      <div className="cat-tabs">
        <Link to="/shop" className={!category ? 'active' : ''}>All Categories</Link>
        {categories.map((c) => (
          <Link key={c.id} to={`/shop?category=${c.id}`} className={category === c.id ? 'active' : ''}>{c.name}</Link>
        ))}
      </div>
      <div className="shop-toolbar">
        <span>
          {heading && <strong>{heading} · </strong>}
          <span className="muted">{loading ? 'Loading…' : `${sorted.length} products`}</span>
        </span>
        <label>
          <span className="muted">Sort by </span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </label>
      </div>
      {!loading && !sorted.length ? (
        <div className="empty">
          <div className="big">🔍</div>
          <p>No products match that search.</p>
          <Link to="/shop" className="btn btn-outline" style={{ marginTop: 16 }}>See all products</Link>
        </div>
      ) : (
        <div className="product-grid">
          {sorted.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </>
  );
}
