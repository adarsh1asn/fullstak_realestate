'use client';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import PropertyCard from './PropertyCard';

export default function NearMeSection() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  async function findNearby() {
    if (!navigator.geolocation) {
      setError('Location is not supported by this browser.');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const data = await api(`/properties?lat=${coords.latitude}&lng=${coords.longitude}&radius=10&limit=6`);
          setItems(data.items || []);
          setLoaded(true);
        } catch (err) {
          setError(err.message || 'Could not load nearby properties.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError('Allow location access to see houses near you, or use Map Search.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions.query({ name: 'geolocation' })
        .then((status) => {
          if (status.state === 'granted') findNearby();
        })
        .catch(() => {});
    }
  }, []);

  return (
    <section className="section-block near-me-section">
      <div className="section-header">
        <h2>Houses near you (within 10 km)</h2>
        <div className="row">
          <button type="button" className="icon-btn" onClick={findNearby} disabled={loading}>
            <MapPin size={15} />
            <span>{loading ? 'Finding nearby homes…' : 'Refresh Near Me'}</span>
          </button>
          <Link className="button-secondary button-link-sm icon-btn" href="/properties?nearMe=1">
            <span>View on map</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
      {error && <p className="map-error">{error}</p>}
      {loaded && items.length > 0 && (
        <div className="grid">
          {items.map((property) => <PropertyCard key={property._id} property={property} />)}
        </div>
      )}
      {loaded && items.length === 0 && !error && (
        <p className="empty-state">No listed homes within 10 km of your current GPS position. Try <Link href="/properties">Map Search</Link> to explore other cities.</p>
      )}
    </section>
  );
}
