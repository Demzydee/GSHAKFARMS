import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { couponSchema } from '../../content/editors';
import type { Coupon } from '../../content/types';
import { lagosToday } from '../../content/pricing';
import { money } from '../../utils/format';
import { api, useCoupons, useSave } from '../api';
import { EditDialog } from './EditDialog';
import { Loading, PageHead } from './common';

function status(c: Coupon) {
  const today = lagosToday();
  if (!c.active) return 'Off';
  if (c.startsAt && today < c.startsAt.slice(0, 10)) return 'Scheduled';
  if (c.endsAt && today > c.endsAt.slice(0, 10)) return 'Expired';
  if (c.maxUses > 0 && (c.uses ?? 0) >= c.maxUses) return 'Used up';
  return 'Active';
}

export function Coupons() {
  const { data = [], isPending } = useCoupons();
  const [editing, setEditing] = useState<{ c?: Coupon } | null>(null);
  const save = useSave((v: { code?: string; body: unknown }) =>
    api(v.code ? `/coupons/${encodeURIComponent(v.code)}` : '/coupons', { method: v.code ? 'PUT' : 'POST', json: v.body }), ['admin', 'coupons']);
  const del = useSave((code: string) => api(`/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' }), ['admin', 'coupons']);
  const open = (c?: Coupon) => { save.reset(); setEditing({ c }); };

  return (
    <>
      <PageHead title="Coupons" intro="Discount codes customers can enter at checkout. To advertise one, put it in the announcement bar under Store settings."
        actions={<button className="btn btn-primary" onClick={() => open()}><Plus size={16} /> Add coupon</button>} />
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Code</th><th>Discount</th><th>Dates</th><th>Used</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.code}>
                  <td><button className="ad-prod" onClick={() => open(c)}><span><strong>{c.code}</strong><span className="muted text-sm">{c.description}</span></span></button></td>
                  <td>{c.type === 'percent' ? `${c.value}% off` : `${money(c.value)} off`}{c.minSubtotal > 0 && <span className="muted text-sm"> over {money(c.minSubtotal)}</span>}</td>
                  <td className="text-sm">{c.startsAt || c.endsAt ? `${c.startsAt || '…'} to ${c.endsAt || '…'}` : 'Any time'}</td>
                  <td>{c.uses ?? 0}{c.maxUses > 0 && ` of ${c.maxUses}`}</td>
                  <td><span className={`tag ${status(c) === 'Active' ? 'tag-ok' : ''}`}>{status(c)}</span></td>
                  <td className="nowrap ad-row-actions">
                    <button className="icon-btn sm" onClick={() => open(c)} aria-label={`Edit ${c.code}`}><Pencil size={16} /></button>
                    <button className="icon-btn sm danger" aria-label={`Delete ${c.code}`} onClick={() => window.confirm(`Delete the code ${c.code}?`) &&
                      del.mutate(c.code, { onSuccess: () => toast.success(`${c.code} deleted`) })}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!data.length && <tr><td colSpan={6} className="muted">No coupons yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <EditDialog title={editing.c ? `Edit ${editing.c.code}` : 'New coupon'} schema={couponSchema}
          initial={(editing.c as unknown as Record<string, unknown>) ?? { code: '', description: '', type: 'percent', value: 10, minSubtotal: 0, startsAt: '', endsAt: '', maxUses: 0, active: true }}
          lock={editing.c ? ['code'] : undefined} saving={save.isPending} error={save.error?.message} onClose={() => setEditing(null)}
          onSave={(body) => save.mutate({ code: editing.c?.code, body }, { onSuccess: () => { toast.success('Coupon saved'); setEditing(null); } })} />
      )}
    </>
  );
}
