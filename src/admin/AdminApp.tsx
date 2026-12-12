// Goldenshak admin panel, served at /admin. Loaded only when someone opens /admin, so shoppers never download it.
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { QueryCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  ExternalLink, FileText, Gauge, Home as HomeIcon, Images, Inbox, KeyRound, LayoutGrid, LogOut, Menu, Package, PanelBottom,
  PanelTop, ReceiptText, Settings, Tag, Users, X,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { useMock } from '../api/client';
import { Field } from '../ui';
import { api, SessionExpired, useSession, type Admin } from './api';
import { Dashboard } from './pages/Dashboard';
import { ProductEditor, Products } from './pages/Products';
import { Categories } from './pages/Categories';
import { Coupons } from './pages/Coupons';
import { ContentEditor } from './pages/ContentEditor';
import { Photos } from './pages/Photos';
import { Orders } from './pages/Orders';
import { Messages } from './pages/Messages';
import { Account, StaffPage } from './pages/Staff';
import '../styles/admin.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: (n, e) => !(e instanceof SessionExpired) && n < 1 } },
  queryCache: new QueryCache({
    onError: (e) => { if (e instanceof SessionExpired) queryClient.invalidateQueries({ queryKey: ['admin', 'session'] }); },
  }),
});

export default function AdminApp() {
  useEffect(() => {
    document.title = 'Admin · Goldenshak Farms';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.append(meta);
    return () => meta.remove();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <Gate />
      <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 3200 }} />
    </QueryClientProvider>
  );
}

function Gate() {
  const { data, isPending, error } = useSession();
  const { pathname } = useLocation();
  if (!useMock && pathname.replace(/\/$/, '') === '/admin/reset-password') return <ResetForm />;
  if (useMock) return <Centered><h1>Admin panel</h1><p className="muted">The site is running on sample data (VITE_MOCK=true), so there is no server to save changes to. Start it with <code>npm run dev</code> instead.</p></Centered>;
  if (isPending) return <div className="page-loading" role="status" aria-label="Loading" />;
  if (error) return <Centered><h1>Can’t reach the server</h1><p className="muted">{(error as Error).message}. Check that the server is running, then reload this page.</p></Centered>;
  if (data.needsSetup) return <AuthForm mode="setup" />;
  if (!data.admin) return <AuthForm mode="login" />;
  return <Shell admin={data.admin} />;
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="ad-center">
      <div className="card ad-auth">
        <img src={`${import.meta.env.BASE_URL}brand/goldenshak-logo.svg`} alt="Goldenshak Farms" className="ad-auth-logo" />
        {children}
      </div>
    </div>
  );
}

function AuthForm({ mode }: { mode: 'login' | 'setup' }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(mode === 'setup' ? '/setup' : '/login', { method: 'POST', json: form });
      await qc.invalidateQueries({ queryKey: ['admin', 'session'] });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  return (
    <Centered>
      <h1>{mode === 'setup' ? 'Set up the admin panel' : 'Staff sign in'}</h1>
      <p className="muted">{mode === 'setup' ? 'Create the owner account. You can add the rest of your team afterwards.' : 'Sign in to edit the Goldenshak Farms website.'}</p>
      <form onSubmit={submit} className="stack">
        {mode === 'setup' && <Field label="Your name"><input required value={form.name} onChange={set('name')} autoComplete="name" /></Field>}
        <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} autoComplete="username" /></Field>
        <Field label="Password" hint={mode === 'setup' ? 'At least 10 characters.' : undefined}>
          <input required type="password" minLength={mode === 'setup' ? 10 : undefined} value={form.password} onChange={set('password')} autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Please wait…' : mode === 'setup' ? 'Create owner account' : 'Sign in'}</button>
      </form>
      {mode === 'login' && <ForgotLink />}
    </Centered>
  );
}

function ForgotLink() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  if (!open) return <button type="button" className="link text-sm ad-forgot" onClick={() => setOpen(true)}>Forgotten your password?</button>;
  if (state === 'sent') return <p className="muted text-sm" role="status">If {email} has a staff account, a reset link is on its way. It works for one hour. No email? An owner can also reset your password under Staff.</p>;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setState('busy');
    setError('');
    try {
      await api('/password/forgot', { method: 'POST', json: { email } });
      setState('sent');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };
  return (
    <form onSubmit={send} className="stack ad-forgot-form">
      <p className="muted text-sm">Enter your staff email and we’ll send you a link to choose a new password.</p>
      <Field label="Staff email"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></Field>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-outline btn-block" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Email me a reset link'}</button>
    </form>
  );
}

function ResetForm() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const token = new URLSearchParams(useLocation().search).get('token') ?? '';
  const [valid, setValid] = useState<boolean | undefined>(token ? undefined : false);
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!token) return;
    api<{ valid: boolean }>(`/password/reset/${encodeURIComponent(token)}`).then((r) => setValid(r.valid), () => setValid(false));
  }, [token]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('The two passwords don’t match.'); return; }
    setBusy(true);
    setError('');
    try {
      await api('/password/reset', { method: 'POST', json: { token, password: form.password } });
      await qc.invalidateQueries({ queryKey: ['admin', 'session'] });
      toast.success('Password changed. You’re signed in.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  if (valid === undefined) return <div className="page-loading" role="status" aria-label="Loading" />;
  if (!valid) {
    return (
      <Centered>
        <h1>This link has expired</h1>
        <p className="muted">Reset links work once, for one hour. Ask for a new one from the sign-in page.</p>
        <Link className="btn btn-primary btn-block" to="/admin">Go to sign in</Link>
      </Centered>
    );
  }
  return (
    <Centered>
      <h1>Choose a new password</h1>
      <form onSubmit={submit} className="stack">
        <Field label="New password" hint="At least 10 characters."><input required type="password" minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
        <Field label="New password again"><input required type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save and sign in'}</button>
      </form>
    </Centered>
  );
}

const NAV: { group: string; items: { to: string; label: string; icon: typeof Gauge; owner?: boolean }[] }[] = [
  { group: '', items: [{ to: '/admin', label: 'Overview', icon: Gauge }] },
  { group: 'Shop', items: [
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
    { to: '/admin/coupons', label: 'Coupons', icon: Tag },
    { to: '/admin/orders', label: 'Orders', icon: ReceiptText },
    { to: '/admin/messages', label: 'Messages', icon: Inbox },
  ] },
  { group: 'Website', items: [
    { to: '/admin/content/home', label: 'Home page', icon: HomeIcon },
    { to: '/admin/content/header', label: 'Header & menu', icon: PanelTop },
    { to: '/admin/content/footer', label: 'Footer', icon: PanelBottom },
    { to: '/admin/pages', label: 'Pages', icon: FileText },
    { to: '/admin/photos', label: 'Photos', icon: Images },
  ] },
  { group: 'Settings', items: [
    { to: '/admin/content/settings', label: 'Store settings', icon: Settings },
    { to: '/admin/staff', label: 'Staff', icon: Users, owner: true },
    { to: '/admin/account', label: 'Your account', icon: KeyRound },
  ] },
];

function Shell({ admin }: { admin: Admin }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [pathname]);
  const logout = async () => {
    await api('/logout', { method: 'POST' }).catch(() => undefined);
    qc.clear();
    navigate('/admin');
    toast.success('Signed out');
  };
  return (
    <div className={`ad ${menu ? 'menu-open' : ''}`}>
      <aside className="ad-side" aria-label="Admin navigation">
        <div className="ad-brand">
          <Link to="/admin"><img src={`${import.meta.env.BASE_URL}brand/goldenshak-logo.svg`} alt="Goldenshak Farms admin" /></Link>
          <button className="icon-btn ad-menu-close" onClick={() => setMenu(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="ad-nav-group">
              {g.group && <p className="ad-nav-title">{g.group}</p>}
              {g.items.filter((i) => !i.owner || admin.role === 'owner').map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/admin'}><Icon size={18} /> {label}</NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="ad-me">
          <div><strong>{admin.name}</strong><span>{admin.role === 'owner' ? 'Owner' : 'Editor'}</span></div>
          <button className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
        </div>
      </aside>
      <div className="ad-main">
        <header className="ad-top">
          <button className="icon-btn ad-menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={18} /></button>
          <span className="ad-top-title">Goldenshak admin</span>
          <a className="btn btn-secondary btn-sm" href="/" target="_blank" rel="noopener">View site <ExternalLink size={14} /></a>
        </header>
        <main className="ad-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/:id" element={<ProductEditor />} />
            <Route path="categories" element={<Categories />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="orders" element={<Orders />} />
            <Route path="messages" element={<Messages />} />
            <Route path="content/:key" element={<ContentEditor />} />
            <Route path="pages" element={<PagesIndex />} />
            <Route path="photos" element={<Photos />} />
            <Route path="staff" element={admin.role === 'owner' ? <StaffPage me={admin} /> : <p>Only owners can manage staff.</p>} />
            <Route path="account" element={<Account admin={admin} />} />
            <Route path="*" element={<p>That admin page doesn’t exist. <Link className="link" to="/admin">Back to the overview</Link></p>} />
          </Routes>
        </main>
      </div>
      {menu && <div className="overlay ad-overlay" onClick={() => setMenu(false)} />}
    </div>
  );
}

function PagesIndex() {
  const pages = [
    { to: '/admin/content/about', title: 'About page', body: 'The farm story, photos and values.' },
    { to: '/admin/content/faq', title: 'FAQ', body: 'Questions and answers. The first few also show on the home page.' },
    { to: '/admin/content/policies', title: 'Policies', body: 'Delivery, returns, privacy, terms, and any new policy pages.' },
    { to: '/admin/content/contact', title: 'Contact page', body: 'Headings on the contact page. Phone, email and address are in Store settings.' },
  ];
  return (
    <>
      <div className="ad-head"><div><h1>Pages</h1><p className="muted">Choose a page to edit.</p></div></div>
      <div className="ad-cards">
        {pages.map((p) => (
          <Link key={p.to} to={p.to} className="card ad-link-card"><h2>{p.title}</h2><p className="muted">{p.body}</p></Link>
        ))}
      </div>
    </>
  );
}
