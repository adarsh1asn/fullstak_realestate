'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import BackBar from '../../components/BackBar';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [nextStats, nextPending, nextUsers] = await Promise.all([
        api('/admin/stats'), api('/admin/properties/pending'), api('/admin/users'),
      ]);
      setStats(nextStats);
      setPending(nextPending);
      setUsers(nextUsers);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user, load]);

  async function review(propertyId, action) {
    try {
      await api(`/admin/properties/${propertyId}/review`, { method: 'PATCH', body: { action } });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function toggleUser(userToUpdate, field) {
    try {
      await api(`/admin/users/${userToUpdate._id}`, { method: 'PATCH', body: { [field]: !userToUpdate[field] } });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <><BackBar backHref="/" /><p className="page-loading">Loading admin tools…</p></>;
  if (user?.role !== 'admin') return <><BackBar backHref="/" /><section className="page-card"><h1>Admin</h1><p>Administrator access is required.</p><Link href="/dashboard">Go to dashboard</Link></section></>;

  return (
    <section className="page-section">
      <BackBar backHref="/" />
      <h1>Admin dashboard</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dashboard-stats">
        <div><strong>{stats?.users ?? '—'}</strong><span>Users</span></div>
        <div><strong>{stats?.properties ?? '—'}</strong><span>Properties</span></div>
        <div><strong>{stats?.pending ?? '—'}</strong><span>Awaiting review</span></div>
      </div>
      <h2>Listings to review</h2>
      <div className="admin-list">
        {pending.map((property) => <article key={property._id}>
          <div><strong>{property.title}</strong><span>{property.city} · {property.owner?.name}</span></div>
          <div className="row"><button onClick={() => review(property._id, 'approve')}>Approve</button><button className="button-secondary" onClick={() => review(property._id, 'reject')}>Reject</button></div>
        </article>)}
        {!pending.length && <p className="empty-state">No listings require review.</p>}
      </div>
      <h2>Users</h2>
      <div className="admin-list">
        {users.map((account) => <article key={account._id}>
          <div><strong>{account.name}</strong><span>{account.email} · {account.role}</span></div>
          <div className="row">
            {account.role === 'agent' && <button className="button-secondary" onClick={() => toggleUser(account, 'verifiedAgent')}>{account.verifiedAgent ? 'Unverify agent' : 'Verify agent'}</button>}
            <button className="button-secondary" onClick={() => toggleUser(account, 'blocked')}>{account.blocked ? 'Unblock' : 'Block'}</button>
          </div>
        </article>)}
      </div>
    </section>
  );
}
