import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LogOut, Package } from 'lucide-react';
import { toast } from 'sonner';
import { Field } from '../ui';
import { useAuth } from '../context/AuthContext';
import { changePassword, updateProfile } from '../api/auth';
import { useMyOrders } from '../api/queries';
import { money } from '../utils/format';
import { ORDER_STATUS, PAYMENT_STATUS } from '../utils/orderLabels';
import { PayNowButton } from './OrderSuccess';

/** Sends signed-out shoppers to the log-in page, then back here afterwards. */
export function RequireCustomer({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return user ? <>{children}</> : <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
}

export function Account() {
  const { user, logout } = useAuth();
  const { state } = useLocation() as { state?: { notice?: string } };
  const orders = useMyOrders(!!user);
  useEffect(() => {
    document.title = 'Your account · Goldenshak Farms';
    if (state?.notice) toast.success(state.notice);
  }, [state?.notice]);
  if (!user) return null;
  return (
    <>
      <div className="account-head">
        <div>
          <h1 className="page-title">Your account</h1>
          <p className="muted">Signed in as {user.email}</p>
        </div>
        <button className="btn btn-outline" onClick={() => logout().then(() => toast.success('You’re logged out'))}><LogOut size={16} /> Log out</button>
      </div>
      <div className="two-col account-grid">
        <section className="card">
          <h2 id="orders">Your orders</h2>
          {orders.isPending ? <p className="muted">Loading your orders…</p> : orders.error ? <p className="error">{orders.error.message}</p> : !orders.data?.length ? (
            <div className="empty">
              <div className="empty-icon"><Package size={30} strokeWidth={1.6} /></div>
              <p>No orders yet. Orders you place while logged in show up here.</p>
              <Link to="/shop" className="btn btn-primary mt-4">Start shopping</Link>
            </div>
          ) : (
            <ul className="order-list">
              {orders.data.map((o) => {
                const pay = o.payment?.status ?? 'unpaid';
                return (
                  <li key={o.id} className="order-item">
                    <div>
                      <Link className="link" to={`/order/${o.id}`}><strong>{o.id}</strong></Link>
                      <span className="muted text-sm">{new Date(o.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })} · {o.payload.lines.length} item{o.payload.lines.length === 1 ? '' : 's'}</span>
                    </div>
                    <div className="order-item-meta">
                      <strong>{money(o.total)}</strong>
                      <span className={`status-pill s-${o.status}`}>{ORDER_STATUS[o.status]}</span>
                      <span className={`status-pill p-${pay}`}>{PAYMENT_STATUS[pay]}</span>
                    </div>
                    {o.payload.paymentMethod === 'card' && pay !== 'paid' && o.status !== 'cancelled' && <PayNowButton orderId={o.id} small />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <div className="stack">
          <ProfileForm />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}

function ProfileForm() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      updateUser(await updateProfile(name));
      toast.success('Name saved');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Your details</h2>
      <Field label="Full name"><input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
      <Field label="Email" hint="Contact us to change the email on your account."><input value={user?.email ?? ''} readOnly disabled /></Field>
      <div><button className="btn btn-primary" disabled={busy || !name.trim() || name === user?.name}>Save</button></div>
    </form>
  );
}

function PasswordForm() {
  const { setSession } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.next !== form.confirm) { setError('The new passwords don’t match.'); return; }
    setBusy(true);
    try {
      const { token } = await changePassword(form.current, form.next);
      setSession(token);
      setForm({ current: '', next: '', confirm: '' });
      toast.success('Password changed. You’ve been logged out everywhere else.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Change password</h2>
      <Field label="Current password"><input required type="password" value={form.current} onChange={set('current')} autoComplete="current-password" /></Field>
      <Field label="New password" hint="At least 8 characters."><input required type="password" minLength={8} value={form.next} onChange={set('next')} autoComplete="new-password" /></Field>
      <Field label="New password again"><input required type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
      {error && <p className="error" role="alert">{error}</p>}
      <div><button className="btn btn-primary" disabled={busy}>Change password</button></div>
    </form>
  );
}
