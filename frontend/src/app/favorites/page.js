'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import PropertyCard from '../../components/PropertyCard';
import BackBar from '../../components/BackBar';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [error, setError] = useState('');

  const loadFavorites = useCallback(async () => {
    try {
      setFavorites(await api('/favorites'));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    if (user) loadFavorites();
  }, [user, loadFavorites]);

  async function remove(propertyId) {
    try {
      await api(`/favorites/${propertyId}`, { method: 'POST' });
      setFavorites((current) => current.filter((favorite) => favorite.property?._id !== propertyId));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <><BackBar backHref="/" /><p className="page-loading">Loading favorites…</p></>;
  if (!user) return <><BackBar backHref="/" /><section className="page-card"><h1>Saved homes</h1><p>Sign in to view and manage your favorites.</p><Link className="button-link" href="/login">Sign in</Link></section></>;

  return (
    <section className="page-section">
      <BackBar backHref="/" />
      <div className="page-heading"><h1>Saved homes</h1></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="grid">
        {favorites.filter((favorite) => favorite.property).map((favorite) => <PropertyCard key={favorite._id} property={favorite.property}>
          <button type="button" className="button-secondary" onClick={() => remove(favorite.property._id)}>Remove favorite</button>
        </PropertyCard>)}
      </div>
      {!favorites.length && <p className="empty-state">You haven’t saved any homes yet. <Link href="/properties">Explore listings</Link>.</p>}
    </section>
  );
}
