import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="card auth">
      <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
      <form onSubmit={submit}>
        {!isLogin && (
          <div className="field"><label>Full name</label><input required value={name} onChange={(e) => setName(e.target.value)} /></div>
        )}
        <div className="field"><label>Email</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label>Password</label><input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{isLogin ? 'Log in' : 'Register'}</button>
        <p className="muted" style={{ fontSize: 'var(--fs-sm)', textAlign: 'center' }}>
          {isLogin ? <>New here? <Link className="link" to="/register">Create an account</Link></> : <>Already have an account? <Link className="link" to="/login">Log in</Link></>}
        </p>
      </form>
    </div>
  );
}
