'use client';
import dynamic from 'next/dynamic';
import { ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { googleMapsLink, loadGoogleMaps } from '../utils/geoUtils';

const LeafletPin = dynamic(
  async () => {
    const rl = await import('react-leaflet');
    const L = (await import('leaflet')).default;
    const pin = L.divIcon({
      className: 'propfinder-marker',
      html: '<span aria-hidden="true"></span>',
      iconSize: [34, 42],
      iconAnchor: [17, 42],
      popupAnchor: [0, -38],
    });
    return function InnerLeafletPin({ lat, lng, title }) {
      return (
        <rl.MapContainer center={[lat, lng]} zoom={14} className="mini-map-container" scrollWheelZoom={false}>
          <rl.TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <rl.Marker position={[lat, lng]} icon={pin}>
            <rl.Popup>{title}</rl.Popup>
          </rl.Marker>
        </rl.MapContainer>
      );
    };
  },
  { ssr: false }
);

const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

export default function PropertyMiniMap({ coordinates, title }) {
  const containerRef = useRef(null);
  const [useFallback, setUseFallback] = useState(!GOOGLE_KEY);

  const hasCoords = Array.isArray(coordinates) && coordinates.length >= 2;
  const lng = hasCoords ? Number(coordinates[0]) : NaN;
  const lat = hasCoords ? Number(coordinates[1]) : NaN;
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng);

  useEffect(() => {
    if (!validCoords || !GOOGLE_KEY || useFallback) return;
    let active = true;
    loadGoogleMaps(GOOGLE_KEY)
      .then((maps) => {
        if (!active || !containerRef.current) return;
        const position = { lat, lng };
        const map = new maps.Map(containerRef.current, {
          center: position,
          zoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
        });
        new maps.Marker({ position, map, title });
      })
      .catch(() => {
        if (active) setUseFallback(true);
      });
    return () => { active = false; };
  }, [validCoords, lat, lng, title, useFallback]);

  if (!validCoords) return null;

  return (
    <section className="mini-map-section">
      <div className="page-heading">
        <h3>Location</h3>
        <a className="button-secondary button-link-sm icon-btn" href={googleMapsLink(lat, lng)} target="_blank" rel="noopener noreferrer">
          <span>Open in Google Maps</span>
          <ExternalLink size={14} />
        </a>
      </div>
      {useFallback ? <LeafletPin lat={lat} lng={lng} title={title} /> : <div ref={containerRef} className="mini-map-container" />}
    </section>
  );
}
