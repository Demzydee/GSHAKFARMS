import { CatalogIcon } from '../ui/icons';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { SearchX, SlidersHorizontal, Star, X } from 'lucide-react';
import { useCategories, useContent, useProducts } from '../api/queries';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { GridSkeleton } from '../components/Skeleton';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { money } from '../utils/format';
import { childrenOf, rootOf, topLevel, treeOrder } from '../utils/categories';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'rating';
const PRICE_BANDS = [
  { id: 'u5', label: `Under ${money(5000)}`, min: 0, max: 5000 },
  { id: '5-20', label: `${money(5000)} – ${money(20000)}`, min: 5000, max: 20000 },
  { id: '20-50', label: `${money(20000)} – ${money(50000)}`, min: 20000, max: 50000 },
  { id: 'o50', label: `Over ${money(50000)}`, min: 50000, max: Infinity },
];
const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price));

export function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? undefined;
  const q = params.get('q') ?? undefined;
  const tag = params.get('tag') ?? undefined;
  const band = params.get('price') ?? '';
  const inStockOnly = params.get('stock') === '1';
  const minRating = Number(params.get('rating') ?? 0);
  const sort = (params.get('sort') as Sort) ?? 'featured';
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data = [], isPending } = useProducts({ category, q, tag });
  const { data: categories = [] } = useCategories();
  const { sections } = useContent('home');

  // Filters live in the URL so results are shareable and survive refresh.
  const setParam = (k: string, v?: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    const b = PRICE_BANDS.find((x) => x.id === band);
    const out = data.filter(
      (p) => (!b || (minPrice(p) >= b.min && minPrice(p) < b.max)) && (!inStockOnly || p.inStock) && (p.rating ?? 0) >= minRating,
    );
    if (sort === 'price-asc') out.sort((a, c) => minPrice(a) - minPrice(c));
    if (sort === 'price-desc') out.sort((a, c) => minPrice(c) - minPrice(a));
    if (sort === 'rating') out.sort((a, c) => (c.rating ?? 0) - (a.rating ?? 0));
    return out;
  }, [data, band, inStockOnly, minRating, sort]);

  const cat = categories.find((c) => c.id === category);
  const catName = cat?.name;
  const parent = cat?.parentId ? categories.find((c) => c.id === cat.parentId) : undefined;
  // Chips: the main categories, then the subcategories of whichever one is chosen.
  const group = rootOf(categories, category);
  const subs = group ? childrenOf(categories, group.id) : [];
  const keep = (extra: Record<string, string>) => {
    const next = new URLSearchParams(params);
    next.delete('category');
    for (const [k, v] of Object.entries(extra)) next.set(k, v);
    const qs = next.toString();
    return qs ? `/shop?${qs}` : '/shop';
  };
  const heading = q ? `Results for “${q}”` : tag ? sections.flatMap((c) => (c.kind === 'collection' && c.tag === tag ? [c.title] : []))[0] ?? `Tagged “${tag}”` : catName ?? 'All products';
  const chips = [
    band && { k: 'price', label: PRICE_BANDS.find((b) => b.id === band)?.label },
    inStockOnly && { k: 'stock', label: 'In stock' },
    minRating > 0 && { k: 'rating', label: `${minRating} stars & up` },
  ].filter(Boolean) as { k: string; label: string }[];

  const filters = (
    <div className="filters">
      <fieldset>
        <legend>Category</legend>
        <Link to="/shop" className={!category ? 'on' : ''}>All categories</Link>
        {treeOrder(categories).map((c) => (
          <Link key={c.id} to={`/shop?category=${c.id}`} className={`${category === c.id ? 'on' : ''} ${c.parentId ? 'sub-link' : ''}`}>
            <CatalogIcon name={c.icon} size={16} className="menu-icon" /> {c.name}
          </Link>
        ))}
      </fieldset>
      <fieldset>
        <legend>Price</legend>
        {PRICE_BANDS.map((b) => (
          <label key={b.id} className="check">
            <input type="radio" name="price" checked={band === b.id} onChange={() => setParam('price', b.id)} /> {b.label}
          </label>
        ))}
        {band && <button className="link" onClick={() => setParam('price')}>Clear price</button>}
      </fieldset>
      <fieldset>
        <legend>Rating</legend>
        {[4.5, 4].map((r) => (
          <label key={r} className="check">
            <input type="radio" name="rating" checked={minRating === r} onChange={() => setParam('rating', String(r))} /> <span className="rating-opt"><Star size={14} className="star-fill" /> {r} & up</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Availability</legend>
        <label className="check">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setParam('stock', e.target.checked ? '1' : undefined)} /> In stock only
        </label>
      </fieldset>
    </div>
  );

  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: category || q || tag ? '/shop' : undefined },
        ...(parent ? [{ label: parent.name, to: `/shop?category=${parent.id}` }] : []), ...(category || q || tag ? [{ label: heading ?? '' }] : [])]} />
      <div className="shop-head">
        <div>
          <h1 className="page-title">{heading}</h1>
          <p className="muted" aria-live="polite">{isPending ? 'Loading…' : `${list.length} products`}</p>
        </div>
        <div className="shop-actions">
          <Dialog.Root open={filtersOpen} onOpenChange={setFiltersOpen}>
            <Dialog.Trigger className="btn btn-outline filter-btn"><SlidersHorizontal size={16} /> Filters{chips.length ? ` (${chips.length})` : ''}</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="overlay" />
              <Dialog.Content className="sheet" aria-describedby={undefined}>
                <div className="drawer-head">
                  <Dialog.Title>Filters</Dialog.Title>
                  <Dialog.Close className="icon-btn" aria-label="Close filters"><X size={18} /></Dialog.Close>
                </div>
                <div className="drawer-body">{filters}</div>
                <div className="drawer-foot"><Dialog.Close className="btn btn-primary btn-lg btn-block">Show {list.length} products</Dialog.Close></div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <label className="sort">
            <span className="muted">Sort</span>
            <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'featured' ? undefined : e.target.value)}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </label>
        </div>
      </div>
      {!q && !tag && topLevel(categories).length > 0 && (
        <nav aria-label="Categories">
          <div className="cat-chips">
            <Link to={keep({})} className={!category ? 'on' : ''} aria-current={!category ? 'page' : undefined}>All</Link>
            {topLevel(categories).map((t) => (
              <Link key={t.id} to={keep({ category: t.id })} className={group?.id === t.id ? 'on' : ''} aria-current={category === t.id ? 'page' : undefined}>{t.name}</Link>
            ))}
          </div>
          {subs.length > 0 && (
            <div className="cat-chips sub">
              <Link to={keep({ category: group!.id })} className={category === group!.id ? 'on' : ''}>All {group!.name.toLowerCase()}</Link>
              {subs.map((c) => (
                <Link key={c.id} to={keep({ category: c.id })} className={category === c.id ? 'on' : ''} aria-current={category === c.id ? 'page' : undefined}>{c.name}</Link>
              ))}
            </div>
          )}
        </nav>
      )}
      {chips.length > 0 && (
        <div className="chips">
          {chips.map((c) => (
            <button key={c.k} className="chip" onClick={() => setParam(c.k)}>{c.label} <X size={14} aria-label="Remove filter" /></button>
          ))}
          <button className="link" onClick={() => setParams(new URLSearchParams(Object.entries({ category, q, tag }).filter(([, v]) => v) as [string, string][]))}>Clear all</button>
        </div>
      )}
      <div className="shop-layout">
        <aside className="shop-side" aria-label="Filters">{filters}</aside>
        <div>
          {isPending ? (
            <GridSkeleton n={12} />
          ) : !list.length ? (
            <div className="empty">
              <div className="empty-icon"><SearchX size={34} strokeWidth={1.6} /></div>
              {/* A category with nothing in it yet, rather than filters that rule everything out. */}
              {cat && !q && !tag && !data.length ? (
                <>
                  <h3>No products here yet</h3>
                  <p>We are still adding products to {cat.name}. Please check back soon.</p>
                </>
              ) : (
                <>
                  <h3>No products match</h3>
                  <p>Try removing a filter or searching for something else.</p>
                </>
              )}
              <Link to="/shop" className="btn btn-outline mt-4">See all products</Link>
            </div>
          ) : (
            <div className="product-grid">
              {list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
