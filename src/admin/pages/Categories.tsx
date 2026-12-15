import { useState } from 'react';
import { ArrowDown, ArrowUp, Camera, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { categorySchema } from '../../content/editors';
import { emptyOf } from '../../content/schema';
import { CatalogIcon } from '../../ui/icons';
import { api, useAdminCategories, useAdminProducts, useSave, type AdminCategory } from '../api';
import { ImagePicker, Thumb } from '../form/ImagePicker';
import { EditDialog } from './EditDialog';
import { Loading, PageHead } from './common';

export function Categories() {
  const { data = [], isPending } = useAdminCategories();
  const { data: products = [] } = useAdminProducts();
  const [editing, setEditing] = useState<{ cat?: AdminCategory } | null>(null);
  const [photoFor, setPhotoFor] = useState<AdminCategory | null>(null);
  const save = useSave((v: { id?: string; body: unknown }) =>
    api(v.id ? `/categories/${v.id}` : '/categories', { method: v.id ? 'PUT' : 'POST', json: v.body }), ['admin', 'categories']);
  const order = useSave((ids: string[]) => api('/categories/order', { method: 'POST', json: { ids } }), ['admin', 'categories']);
  const del = useSave((id: string) => api(`/categories/${id}`, { method: 'DELETE' }), ['admin', 'categories']);

  const move = (i: number, to: number) => {
    const ids = data.map((c) => c.id);
    [ids[i], ids[to]] = [ids[to], ids[i]];
    order.mutate(ids, { onError: (e) => toast.error(e.message) });
  };
  const remove = (c: AdminCategory) => {
    if (!window.confirm(`Delete the ${c.name} category?`)) return;
    del.mutate(c.id, { onSuccess: () => toast.success(`${c.name} deleted`), onError: (e) => toast.error(e.message) });
  };

  return (
    <>
      <PageHead title="Categories" intro="Main categories (like Fresh Farm Produce) group subcategories (like Peppers). They appear in the menu, the home page, the shop filters and the footer, in this order."
        actions={<button className="btn btn-primary" onClick={() => { save.reset(); setEditing({}); }}><Plus size={16} /> Add category</button>} />
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Order</th><th>Category</th><th>Products</th><th>On site</th><th /></tr></thead>
            <tbody>
              {data.map((c, i) => (
                <tr key={c.id} className={c.visible === false ? 'muted-row' : ''}>
                  <td className="nowrap">
                    <button className="icon-btn sm" disabled={i === 0 || order.isPending} onClick={() => move(i, i - 1)} aria-label={`Move ${c.name} up`}><ArrowUp size={16} /></button>
                    <button className="icon-btn sm" disabled={i === data.length - 1 || order.isPending} onClick={() => move(i, i + 1)} aria-label={`Move ${c.name} down`}><ArrowDown size={16} /></button>
                  </td>
                  <td>
                    <div className="ad-prod">
                      <button type="button" className="ad-photo-btn" onClick={() => setPhotoFor(c)} aria-label={`Change the photo of ${c.name}`} title="Change photo">
                        {c.image ? <Thumb image={c.image} size={48} /> : <span className="af-thumb empty" style={{ background: `var(--tint-${c.tint})` }}><CatalogIcon name={c.icon} size={20} /></span>}
                        <span className="ad-photo-cam" aria-hidden><Camera size={14} /></span>
                      </button>
                      <button type="button" className="ad-prod-name" onClick={() => { save.reset(); setEditing({ cat: c }); }}>
                        <strong>{c.name}</strong>
                        <span className="muted text-sm">{c.parentId ? `Under ${data.find((t) => t.id === c.parentId)?.name ?? c.parentId} · ` : 'Main category · '}{c.blurb}</span>
                      </button>
                    </div>
                  </td>
                  <td>{products.filter((p) => p.categoryId === c.id).length}</td>
                  <td>{c.visible === false ? 'Hidden' : 'Shown'}</td>
                  <td className="nowrap ad-row-actions">
                    <button className="icon-btn sm" onClick={() => { save.reset(); setEditing({ cat: c }); }} aria-label={`Edit ${c.name}`}><Pencil size={16} /></button>
                    <button className="icon-btn sm danger" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ImagePicker open={!!photoFor} onOpenChange={(o) => !o && setPhotoFor(null)} current={photoFor?.image}
        onPick={(image) => photoFor && save.mutate({ id: photoFor.id, body: { ...photoFor, image } },
          { onSuccess: () => toast.success(`${photoFor.name}: photo saved`), onError: (e) => toast.error(e.message) })} />
      {editing && (
        <EditDialog title={editing.cat ? `Edit ${editing.cat.name}` : 'New category'} schema={categorySchema}
          initial={(editing.cat as unknown as Record<string, unknown>) ?? { ...emptyOf(categorySchema), icon: 'package', tint: 'green', visible: true }} lock={editing.cat ? ['id'] : undefined}
          saving={save.isPending} error={save.error?.message} onClose={() => setEditing(null)}
          onSave={(body) => save.mutate({ id: editing.cat?.id, body }, { onSuccess: () => { toast.success('Category saved'); setEditing(null); } })} />
      )}
    </>
  );
}
