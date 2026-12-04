'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import PropertyCard from '../../components/PropertyCard';
import BackBar from '../../components/BackBar';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([api('/properties/mine'), api('/inquiries'), api('/saved-searches')])
      .then(([listings, receivedInquiries, searches]) => {
        setProperties(listings);
        setInquiries(receivedInquiries);
        setSavedSearches(searches);
      })
      .catch((requestError) => setError(requestError.message));
  }, [user]);

  async function deleteListing(propertyId) {
    if (!window.confirm('Delete this listing?')) return;
    try {
      await api(`/properties/${propertyId}`, { method: 'DELETE' });
      setProperties((current) => current.filter((property) => property._id !== propertyId));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteSavedSearch(searchId) {
    try {
      await api(`/saved-searches/${searchId}`, { method: 'DELETE' });
      setSavedSearches((current) => current.filter((search) => search._id !== searchId));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <><BackBar backHref="/" /><p className="page-loading">Loading your dashboard…</p></>;
  if (!user) return <><BackBar backHref="/" /><section className="page-card"><h1>Dashboard</h1><p>Sign in to manage your listings and saved searches.</p><Link className="button-link" href="/login">Sign in</Link></section></>;

  return (
    <section className="page-section">
      <BackBar backHref="/" />
      <div className="page-heading"><h1>Hi, {user.name}</h1>
        {['owner', 'agent'].includes(user.role) && <Link className="button-link" href="/add-property">Add a property</Link>}
      </div>
      <div className="dashboard-stats">
        <div><strong>{properties.length}</strong><span>Your listings</span></div>
        <div><strong>{inquiries.length}</strong><span>Inquiries received</span></div>
        <div><strong>{user.role}</strong><span>Account type</span></div>
      </div>
      {user.role === 'admin' && <Link className="button-link" href="/admin">Open admin dashboard</Link>}
      <h2>Your listings</h2>
      {error && <p className="form-error" role="alert">{error}</p>}
      {properties.length ? <div className="grid">{properties.map((property) => <PropertyCard key={property._id} property={property}>
        <span className={`status-pill status-${property.status}`}>{property.status}</span>
        {['owner', 'agent'].includes(user.role) && <button type="button" className="button-secondary" onClick={() => deleteListing(property._id)}>Delete</button>}
      </PropertyCard>)}</div> : <p className="empty-state">You haven’t listed a home yet.</p>}
      <h2>Saved searches</h2>
      {savedSearches.length ? <div className="admin-list">{savedSearches.map((search) => <article key={search._id}>
        <div><strong>{search.name}</strong><span>{search.filters?.city || 'All locations'} · {search.filters?.listingType === 'rent' ? 'Rent' : 'Buy'}</span></div>
        <button type="button" className="button-secondary" onClick={() => deleteSavedSearch(search._id)}>Delete</button>
      </article>)}</div> : <p className="empty-state">No saved searches yet.</p>}
      <h2>Recent inquiries</h2>
      {inquiries.length ? <div className="inquiry-list">{inquiries.slice(0, 5).map((inquiry) => <article key={inquiry._id}>
        <strong>{inquiry.from?.name || 'Interested buyer'}</strong>
        <span>{inquiry.property?.title}</span>
        <p>{inquiry.message}</p>
      </article>)}</div> : <p className="empty-state">No inquiries yet.</p>}
    </section>
  );
}
