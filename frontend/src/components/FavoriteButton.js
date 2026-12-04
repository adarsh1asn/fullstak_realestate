'use client';

import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function FavoriteButton({ propertyId }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/favorites')
      .then((favorites) => setSaved(favorites.some((favorite) => favorite.property?._id === propertyId)))
      .catch(() => {});
  }, [user, propertyId]);

  async function toggle() {
    if (!user) {
      setError('Sign in to save this home.');
      return;
    }
    try {
      const result = await api(`/favorites/${propertyId}`, { method: 'POST' });
      setSaved(result.saved);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div>
      <button type="button" className={saved ? 'button-secondary' : ''} onClick={toggle}>
        {saved ? 'Saved' : 'Save home'}
      </button>
      {error && <small className="form-error">{error}</small>}
    </div>
  );
}
