import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Field } from '../../ui';
import { api, useSave, useStaff, type Admin, type Role } from '../api';
import { Loading, PageHead, when } from './common';

export function StaffPage({ me }: { me: Admin }) {
  const { data = [], isPending } = useStaff();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'editor' as Role });
  const add = useSave((v: typeof form) => api('/staff', { method: 'POST', json: v }), ['admin', 'staff']);
  const patch = useSave((v: { id: number; role?: Role; password?: string }) => api(`/staff/${v.id}`, { method: 'PATCH', json: v }), ['admin', 'staff']);
  const del = useSave((id: number) => api(`/staff/${id}`, { method: 'DELETE' }), ['admin', 'staff']);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate(form, { onSuccess: () => { toast.success(`${form.name} can now sign in`, { description: 'Send them the password privately. They can change it under Your account.' }); setAdding(false); setForm({ name: '', email: '', password: '', role: 'editor' }); } });
  };
  const reset = (id: number, name: string) => {
    const pw = window.prompt(`New password for ${name} (at least 10 characters):`);
    if (pw) patch.mutate({ id, password: pw }, { onSuccess: () => toast.success(`Password changed for ${name}`), onError: (e) => toast.error(e.message) });
  };
  return (
    <>
      <PageHead title="Staff" intro="Editors can change products, pages and settings. Owners can also add and remove staff."
        actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add staff member</button>} />
      {adding && (
        <form className="card ad-form" onSubmit={submit}>
          <h2>New staff member</h2>
          <div className="form-grid">
            <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Temporary password" hint="At least 10 characters. Share it privately."><input required minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
            <Field label="Role"><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}><option value="editor">Editor</option><option value="owner">Owner</option></select></Field>
          </div>
          {add.error && <p className="error">{add.error.message}</p>}
          <div className="ad-row-actions"><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" disabled={add.isPending}>Add</button></div>
        </form>
      )}
      {isPending ? <Loading /> : (
        <div className="card ad-table-card">
          <table className="ad-table">
            <thead><tr><th>Name</th><th>Role</th><th>Added</th><th /></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id}>
                  <td><span className="ad-stack"><strong>{s.name}{s.id === me.id && ' (you)'}</strong><span className="muted text-sm">{s.email}</span></span></td>
                  <td>
                    <select className="input input-sm" value={s.role} aria-label={`Role of ${s.name}`}
                      onChange={(e) => patch.mutate({ id: s.id, role: e.target.value as Role }, { onError: (err) => toast.error(err.message) })}>
                      <option value="editor">Editor</option><option value="owner">Owner</option>
                    </select>
                  </td>
                  <td>{when(s.created_at)}</td>
                  <td className="nowrap ad-row-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => reset(s.id, s.name)}>Reset password</button>
                    {s.id !== me.id && <button className="icon-btn sm danger" aria-label={`Remove ${s.name}`} onClick={() => window.confirm(`Remove ${s.name}? They will be signed out.`) &&
                      del.mutate(s.id, { onSuccess: () => toast.success(`${s.name} removed`) })}><Trash2 size={16} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Account({ admin }: { admin: Admin }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const save = useSave((v: { current: string; next: string }) => api('/me/password', { method: 'POST', json: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.next !== form.confirm) { setError('The new passwords don’t match.'); return; }
    save.mutate(form, { onSuccess: () => { toast.success('Password changed'); setForm({ current: '', next: '', confirm: '' }); }, onError: (err) => setError(err.message) });
  };
  return (
    <>
      <PageHead title="Your account" intro={`Signed in as ${admin.name} (${admin.email}).`} />
      <form className="card ad-form ad-narrow" onSubmit={submit}>
        <h2>Change password</h2>
        <div className="stack">
          <Field label="Current password"><input required type="password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 10 characters."><input required minLength={10} type="password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="New password again"><input required type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" /></Field>
          {error && <p className="error" role="alert">{error}</p>}
          <div><button className="btn btn-primary" disabled={save.isPending}>Change password</button></div>
        </div>
      </form>
    </>
  );
}
