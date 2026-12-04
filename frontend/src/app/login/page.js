'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import BackBar from '../../components/BackBar';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      signIn(await authService.login({ email, password }));
      router.push('/dashboard');
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-shell">
      <BackBar backHref="/" variant="compact" />
      <form onSubmit={submit} className="auth-card">
        <h1>Sign in</h1>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <p className="form-error" role="alert">{err}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="auth-switch">New to PropFinder? <Link href="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
