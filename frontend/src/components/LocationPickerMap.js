'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { geocodeWithNominatim } from '../utils/geoUtils';

const LeafletPicker = dynamic(
  async () => {
    const rl = await import('react-leaflet');
    const L = (await import('leaflet')).default;
    const pin = L.divIcon({
      className: 'propfinder-marker',
      html: '<span aria-hidden="true"></span>',
      iconSize: [34, 42],
      iconAnchor: [17, 42],
    });
    function ClickHandler({ onSelect }) {
      rl.useMapEvents({
        click: (e) => {
          const wrapped = e.latlng.wrap();
          onSelect(wrapped.lat, wrapped.lng);
        },
      });
      return null;
    }
    function CenterSync({ lat, lng }) {
      const map = rl.useMap();
      useEffect(() => {
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          map.flyTo([lat, lng], 14, { duration: 0.4 });
        }
      }, [lat, lng, map]);
      return null;
    }
    return function InnerLeafletPicker({ lat, lng, onSelect }) {
      const center = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : [21.35, 74.88];
      return (
        <rl.MapContainer center={center} zoom={12} className="picker-map-container">
          <rl.TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickHandler onSelect={onSelect} />
          <CenterSync lat={lat} lng={lng} />
          {Number.isFinite(lat) && Number.isFinite(lng) && <rl.Marker position={[lat, lng]} icon={pin} />}
        </rl.MapContainer>
      );
    };
  },
  { ssr: false }
);

export default function LocationPickerMap({ lat, lng, onPick }) {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const parsedLat = lat !== '' ? Number(lat) : NaN;
  const parsedLng = lng !== '' ? Number(lng) : NaN;

  async function findPlace() {
    const q = query.trim();
    if (!q) return;
    setBusy(true);
    setError('');
    try {
      const hit = await geocodeWithNominatim(q);
      onPick(hit.lat, hit.lng);
    } catch (err) {
      setError(err.message || 'Location lookup failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="picker-wrapper">
      <div className="map-place-search">
        <input
          type="search"
          aria-label="Search address or city to place pin"
          placeholder="Search address or city to drop pin on map…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              findPlace();
            }
          }}
        />
        <button type="button" className="alt" onClick={findPlace} disabled={busy}>
          {busy ? 'Finding…' : 'Find on map'}
        </button>
      </div>
      {error && <p className="map-error">{error}</p>}
      <p className="picker-hint">Click anywhere on the map to set the exact property pin.</p>
      <LeafletPicker
        lat={parsedLat}
        lng={parsedLng}
        onSelect={(pickedLat, pickedLng) => onPick(pickedLat, pickedLng)}
      />
    </div>
  );
}
