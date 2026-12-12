import { useEffect, useState, type FormEvent } from 'react';
import { Field } from '../ui';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { checkResetToken, forgotPassword, resetPassword } from '../api/auth';

/** Where to go after signing in: the ?next= page if it is one of ours, otherwise the account page. */
function useNext() {
  const [params] = useSearchParams();
  const next = params.get('next') ?? '';
  return next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const next = useNext();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  useEffect(() => { document.title = `${isLogin ? 'Log in' : 'Create an account'} · Goldenshak Farms`; }, [isLogin]);

  if (user && !busy) return <Navigate to={next} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const keepNext = next !== '/account' ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <div className="card auth">
      <h1 className="auth-title">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
      <form onSubmit={submit}>
        {!isLogin && (
          <Field label="Full name"><input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        )}
        <Field label="Email"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Password" hint={isLogin ? undefined : 'At least 8 characters.'}>
          <input required type="password" minLength={isLogin ? undefined : 8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isLogin ? 'current-password' : 'new-password'} />
        </Field>
        {isLogin && <Link className="link text-sm" to="/forgot-password">Forgot your password?</Link>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="muted text-sm text-center">
          {isLogin
            ? <>New here? <Link className="link" to={`/register${keepNext}`}>Create an account</Link></>
            : <>Already have an account? <Link className="link" to={`/login${keepNext}`}>Log in</Link></>}
        </p>
      </form>
    </div>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (sent) {
    return (
      <div className="card status-card">
        <MailCheck size={48} className="success" />
        <h1>Check your email</h1>
        <p className="muted">If there is an account for <strong>{email}</strong>, we’ve sent it a link to choose a new password. The link works for one hour.</p>
        <Link to="/login" className="btn btn-primary">Back to log in</Link>
      </div>
    );
  }
  return (
    <div className="card auth">
      <h1 className="auth-title">Forgot your password?</h1>
      <p className="muted">Enter the email you shop with and we’ll send you a link to reset it.</p>
      <form onSubmit={submit}>
        <Field label="Email"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <p className="muted text-sm text-center"><Link className="link" to="/login">Back to log in</Link></p>
      </form>
    </div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [valid, setValid] = useState<boolean | undefined>(token ? undefined : false);
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!token) return;
    checkResetToken(token).then((r) => setValid(r.valid), () => setValid(false));
  }, [token]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('The two passwords don’t match.'); return; }
    setBusy(true);
    setError('');
    try {
      const r = await resetPassword(token, form.password);
      setSession(r.token, r.user);
      navigate('/account', { replace: true, state: { notice: 'Your password has been changed.' } });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  if (valid === undefined) return <p className="muted">Checking your link…</p>;
  if (!valid) {
    return (
      <div className="card status-card">
        <h1>This link has expired</h1>
        <p className="muted">Reset links work once, for one hour. Ask for a new one and use the newest email.</p>
        <Link to="/forgot-password" className="btn btn-primary">Send a new link</Link>
      </div>
    );
  }
  return (
    <div className="card auth">
      <h1 className="auth-title">Choose a new password</h1>
      <form onSubmit={submit}>
        <Field label="New password" hint="At least 8 characters."><input required type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
        <Field label="New password again"><input required type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form>
    </div>
  );
}
