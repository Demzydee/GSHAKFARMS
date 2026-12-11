import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { productSchema } from '../../content/editors';
import { emptyOf } from '../../content/schema';
import { CatalogIcon } from '../../ui/icons';
import { money, priceRange } from '../../utils/format';
import { api, useAdminCategories, useAdminProducts, useSave, type AdminProduct } from '../api';
import { SchemaForm } from '../form/SchemaForm';
import { Thumb } from '../form/ImagePicker';
import { Loading, PageHead, SaveBar, useDraft } from './common';

export function Products() {
  const { data = [], isPending } = useAdminProducts();
  const { data: cats = [] } = useAdminCategories();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [show, setShow] = useState<'all' | 'hidden' | 'out'>('all');
  const toggle = useSave((p: AdminProduct) => api(`/products/${p.id}`, { method: 'PUT', json: p }), ['admin', 'products']);

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return data.filter((p) => (!ql || p.name.toLowerCase().includes(ql)) && (!cat || p.categoryId === cat) &&
      (show === 'all' || (show === 'hidden' ? !p.published : !p.inStock)));
  }, [data, q, cat, show]);
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? id;

  const flip = (p: AdminProduct, k: 'inStock' | 'published') =>
    toggle.mutate({ ...p, [k]: !p[k] }, {
      onSuccess: () => toast.success(`${p.name}: ${k === 'inStock' ? (p.inStock ? 'out of stock' : 'back in stock') : p.published ? 'hidden from the site' : 'shown on the site'}`),
      onError: (e) => toast.error(e.message),
    });

  return (
    <>
      <PageHead title="Products" intro={`${data.length} products. Click a product to change its name, photo, sizes and prices.`}
        actions={<Link to="/admin/products/new" className="btn btn-primary"><Plus size={16} /> Add product</Link>} />
      <div className="ad-toolbar">
        <label className="af-search"><Search size={16} /><input placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></label>
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input" value={show} onChange={(e) => setShow(e.target.value as typeof show)} aria-label="Show">
          <option value="all">All products</option>
          <option value="out">Out of stock</option>
          <option value="hidden">Hidden from the site</option>
        </select>
      </div>
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>In stock</th><th>On site</th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={p.published ? '' : 'muted-row'}>
                  <td>
                    <Link to={`/admin/products/${p.id}`} className="ad-prod">
                      {p.image ? <Thumb image={p.image} size={48} /> : <span className="af-thumb empty"><CatalogIcon name={p.icon} size={20} /></span>}
                      <span><strong>{p.name}</strong>{p.badge && <span className="tag">{p.badge}</span>}</span>
                    </Link>
                  </td>
                  <td>{catName(p.categoryId)}</td>
                  <td className="nowrap">{p.variants.length ? priceRange(p.variants.map((v) => v.price)) : '—'}</td>
                  <td><Toggle on={p.inStock} label={`${p.name} in stock`} onClick={() => flip(p, 'inStock')} /></td>
                  <td><Toggle on={p.published} label={`${p.name} shown on the site`} onClick={() => flip(p, 'published')} /></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={5} className="muted">No products match.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <label className="af-switch compact" title={label}>
      <input type="checkbox" checked={on} onChange={onClick} aria-label={label} />
      <span className="af-switch-track" aria-hidden />
    </label>
  );
}

const NEW_PRODUCT = { ...emptyOf(productSchema), icon: 'package', inStock: true, published: true, variants: [{ id: '', label: '', price: 0 }] };

export function ProductEditor() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { data: products, isPending } = useAdminProducts();
  const product = (isNew ? NEW_PRODUCT : products?.find((p) => p.id === id)) as (Partial<AdminProduct> & Record<string, unknown>) | undefined;
  const { draft, setDraft, dirty, reset } = useDraft(product);
  const save = useSave((v: unknown) => api<AdminProduct>(isNew ? '/products' : `/products/${id}`, { method: isNew ? 'POST' : 'PUT', json: v }), ['admin', 'products']);
  const del = useSave(() => api(`/products/${id}`, { method: 'DELETE' }), ['admin', 'products']);

  if (isPending && !isNew) return <Loading />;
  if (!product || !draft) return <p>Product not found. <Link className="link" to="/admin/products">Back to products</Link></p>;
  const name = String(draft.name || 'New product');
  const variants = (draft.variants as { price: number }[]) ?? [];

  const onSave = () => save.mutate(draft, {
    onSuccess: (p) => {
      toast.success(`${p.name} saved`, { description: p.published ? 'Live on the website.' : 'Hidden from the website.' });
      if (isNew) navigate(`/admin/products/${p.id}`, { replace: true });
    },
  });
  const onDelete = () => {
    if (!window.confirm(`Delete ${name}? This can’t be undone. To take it off the site for now, turn off “Show on the website” instead.`)) return;
    del.mutate(undefined, { onSuccess: () => { toast.success(`${name} deleted`); navigate('/admin/products'); } });
  };

  return (
    <>
      <PageHead title={name}
        intro={<><Link className="link" to="/admin/products">Products</Link> › {isNew ? 'New' : 'Edit'}{variants.length > 0 && ` · from ${money(Math.min(...variants.map((v) => Number(v.price) || 0)))}`}</>}
        actions={!isNew && (
          <>
            {product.published && <a className="btn btn-secondary btn-sm" href={`/products/${product.slug}`} target="_blank" rel="noopener">View on site <ExternalLink size={14} /></a>}
            <button type="button" className="btn btn-ghost btn-sm danger" onClick={onDelete}><Trash2 size={14} /> Delete</button>
          </>
        )} />
      <div className="card ad-form">
        <SchemaForm schema={productSchema} value={draft} onChange={setDraft} />
      </div>
      <SaveBar dirty={dirty || isNew} saving={save.isPending} onSave={onSave} onDiscard={() => { reset(); save.reset(); }} error={save.error?.message} />
    </>
  );
}
