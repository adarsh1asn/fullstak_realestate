'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import BackBar from '../../components/BackBar';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      signIn(await authService.register(form));
      router.push('/dashboard');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <BackBar backHref="/" variant="compact" />
      <form onSubmit={submit} className="auth-card">
        <h1>Create an account</h1>
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required /></label>
        <label>Password<input type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required /></label>
        <label>Account type<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="buyer">Home seeker</option><option value="owner">Property owner</option><option value="agent">Real estate agent</option>
        </select></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="auth-switch">Already registered? <Link href="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
