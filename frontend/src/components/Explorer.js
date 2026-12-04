'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import FilterPanel from './FilterPanel';
import PropertyCard from './PropertyCard';

const MapView = dynamic(() => import('./MapView'), { ssr: false });

export default function Explorer({ initial, initialFilters = {}, autoNearMe = false }) {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ listingType: '', sort: 'newest', ...initialFilters });
  const [geo, setGeo] = useState({});            // { bounds } | { lat, lng, radius } | { polygon }
  const [data, setData] = useState(initial);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [mobileView, setMobileView] = useState(autoNearMe ? 'map' : 'list');

  useEffect(() => {
    if (mobileView === 'map') {
      const id = setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
      return () => clearTimeout(id);
    }
  }, [mobileView]);

  const run = useCallback(async () => {
    const qs = new URLSearchParams({ ...filters, ...geo, page, limit: 12 });
    [...qs.keys()].forEach((k) => !qs.get(k) && qs.delete(k));
    try {
      setData(await api(`/properties?${qs}`));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [filters, geo, page]);

  useEffect(() => { run(); }, [run]);
  const set = (k) => (e) => { setPage(1); setFilters((current) => ({ ...current, [k]: e.target.value })); };
  const applyGeo = useCallback((nextGeo, options = {}) => {
    setPage(1);
    if (options.clearCity) {
      setFilters((current) => (current.city ? { ...current, city: '' } : current));
    }
    setGeo(nextGeo);
  }, []);
  const clearGeo = useCallback(() => { setPage(1); setGeo({}); }, []);

  async function saveSearch() {
    if (!user) {
      setError('Sign in to save searches and receive alerts.');
      return;
    }
    const name = prompt('Name this search');
    if (!name) return;
    const { city, listingType, minPrice, maxPrice, bhk } = filters;
    try {
      await api('/saved-searches', { method: 'POST', body: { name, filters: { city, listingType, minPrice: +minPrice || undefined, maxPrice: +maxPrice || undefined, bhk: bhk ? [+bhk] : [] } } });
      setError('');
      alert('Search saved. You will get alerts for new matches.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const totalPages = Math.max(1, data.pages || 1);

  return (
    <>
      <FilterPanel filters={filters} onChange={set} onSave={saveSearch} hasGeo={Object.keys(geo).length > 0} onClear={clearGeo} />
      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="mobile-view-tabs" role="tablist" aria-label="Results view">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'list'}
          className={mobileView === 'list' ? '' : 'alt'}
          onClick={() => setMobileView('list')}
        >
          List ({data.total || 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'map'}
          className={mobileView === 'map' ? '' : 'alt'}
          onClick={() => setMobileView('map')}
        >
          Map
        </button>
      </div>

      <div className="split">
        <div className={mobileView === 'map' ? 'is-hidden-mobile' : ''}>
          <p className="results-count">{data.total || 0} properties found</p>
          <div className="grid">
            {(data.items || []).map((property) => <PropertyCard key={property._id} property={property} />)}
            {!data.items?.length && <p className="empty-state">No homes match these filters. Try widening your search.</p>}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="alt" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {data.page || 1} / {totalPages}</span>
            <button className="alt" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
        <div className={mobileView === 'list' ? 'is-hidden-mobile' : ''}>
          <MapView items={data.items || []} geo={geo} autoNearMe={autoNearMe} onGeo={applyGeo} onClearGeo={clearGeo} />
        </div>
      </div>
    </>
  );
}
