'use client';
import { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  CircleMarker,
  Polyline,
  Polygon,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { api, inr } from '../services/api';
import { clamp, geocodeWithNominatim, googleMapsLink, hasSelfIntersection } from '../utils/geoUtils';

const propertyIcon = L.divIcon({
  className: 'propfinder-marker',
  html: '<span aria-hidden="true"></span>',
  iconSize: [34, 42],
  iconAnchor: [17, 42],
  popupAnchor: [0, -38],
});

const currentLocationIcon = L.divIcon({
  className: 'propfinder-location-marker',
  html: '<span aria-hidden="true"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
});

function Interactions({ mode, onPick, onPoint }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const isDrawing = mode === 'radius' || mode === 'draw';
    container.classList.toggle('is-drawing', isDrawing);
    return () => container.classList.remove('is-drawing');
  }, [map, mode]);

  useMapEvents({
    click: (e) => {
      const wrapped = e.latlng.wrap();
      if (mode === 'radius') onPick(wrapped);
      else if (mode === 'draw') onPoint([wrapped.lng, wrapped.lat]);
    },
  });
  return null;
}

function Ref({ setMap }) {
  const instance = useMap();
  useEffect(() => {
    setMap(instance);
    instance.invalidateSize();
    const container = instance.getContainer();
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        instance.invalidateSize({ pan: false });
      });
      observer.observe(container);
    }
    return () => {
      observer?.disconnect();
      setMap(null);
    };
  }, [instance, setMap]);
  return null;
}

function FitMarkers({ items, hasGeo }) {
  const map = useMap();

  useEffect(() => {
    if (hasGeo) return;
    const points = items
      .map((property) => property.location?.coordinates)
      .filter((coordinates) => Array.isArray(coordinates) && coordinates.length === 2)
      .map(([lng, lat]) => [Number(lat), Number(lng)])
      .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

    if (!points.length) return;
    if (points.length === 1) map.flyTo(points[0], 14, { duration: 0.5 });
    else map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }, [items, hasGeo, map]);

  return null;
}

export default function LeafletMapView({ items, geo = {}, autoNearMe = false, onGeo, onClearGeo, notice = '' }) {
  const [map, setMap] = useState(null);
  const [mode, setMode] = useState('pan');
  const [radius, setRadius] = useState(10);
  const [circle, setCircle] = useState(null);
  const [poly, setPoly] = useState([]);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const hasGeo = Object.keys(geo || {}).length > 0;

  useEffect(() => {
    if (!hasGeo) {
      setCircle(null);
      setPoly([]);
      setMode('pan');
      setLocationError('');
    }
  }, [hasGeo]);

  const focusRadius = (center, radiusKm) => {
    if (!map) return;
    const bounds = L.latLng(center.lat, center.lng).toBounds(radiusKm * 2000);
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 15 });
  };

  useEffect(() => {
    if (autoNearMe && map && !autoTriggered) {
      setAutoTriggered(true);
      locateAndSearch();
    }
  }, [autoNearMe, map, autoTriggered]);

  const searchPlace = async (e) => {
    e.preventDefault();
    const q = placeQuery.trim();
    if (!q) return;
    setSearchingPlace(true);
    setLocationError('');
    try {
      const hit = await geocodeWithNominatim(q);
      setCircle(null);
      setPoly([]);
      setMode('pan');
      if (hit.bbox && map) {
        const [south, north, west, east] = hit.bbox;
        const clampedWest = clamp(west, -180, 180);
        const clampedSouth = clamp(south, -90, 90);
        const clampedEast = clamp(east, -180, 180);
        const clampedNorth = clamp(north, -90, 90);
        const spanLat = Math.abs(clampedNorth - clampedSouth);
        const spanLng = Math.abs(clampedEast - clampedWest);
        if (spanLat >= 0.04 && spanLng >= 0.04) {
          map.fitBounds([[clampedSouth, clampedWest], [clampedNorth, clampedEast]], { padding: [20, 20], maxZoom: 14 });
          onGeo({ bounds: [clampedWest, clampedSouth, clampedEast, clampedNorth].join(',') }, { clearCity: true });
        } else {
          const next = { lat: hit.lat, lng: hit.lng };
          setCircle(next);
          focusRadius(next, radius);
          onGeo({ lat: next.lat, lng: next.lng, radius }, { clearCity: true });
        }
      } else {
        const next = { lat: hit.lat, lng: hit.lng };
        setCircle(next);
        focusRadius(next, radius);
        onGeo({ lat: next.lat, lng: next.lng, radius }, { clearCity: true });
      }
    } catch {
      try {
        const res = await api(`/properties?city=${encodeURIComponent(q)}&limit=20`);
        const coords = (res.items || [])
          .map((item) => item.location?.coordinates)
          .filter((c) => Array.isArray(c) && c.length >= 2)
          .map(([lng, lat]) => [Number(lat), Number(lng)])
          .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
        if (coords.length && map) {
          setCircle(null);
          setPoly([]);
          setMode('pan');
          map.fitBounds(coords, { padding: [40, 40], maxZoom: 14 });
          const b = map.getBounds();
          onGeo({
            bounds: [
              clamp(b.getWest(), -180, 180),
              clamp(b.getSouth(), -90, 90),
              clamp(b.getEast(), -180, 180),
              clamp(b.getNorth(), -90, 90),
            ].join(','),
          }, { clearCity: true });
        } else {
          setLocationError(`Could not find "${q}" on the map.`);
        }
      } catch (err) {
        setLocationError(err.message || 'Location search failed');
      }
    } finally {
      setSearchingPlace(false);
    }
  };

  const searchHere = () => {
    if (!map) {
      setLocationError('The map is still loading. Please try again.');
      return;
    }
    setCircle(null);
    setPoly([]);
    setMode('pan');
    const b = map.getBounds();
    const west = clamp(b.getWest(), -180, 180);
    const south = clamp(b.getSouth(), -90, 90);
    const east = clamp(b.getEast(), -180, 180);
    const north = clamp(b.getNorth(), -90, 90);
    if (west >= east || south >= north) {
      setLocationError('Zoom in slightly to search a valid map area.');
      return;
    }
    onGeo({ bounds: [west, south, east, north].join(',') });
    setLocationError('');
  };

  const applyRadius = (center) => {
    setPoly([]);
    setCircle(center);
    setLocationError('');
    setMode('pan');
    focusRadius(center, radius);
    onGeo({ lat: center.lat, lng: center.lng, radius });
  };

  const addPolygonPoint = (pt) => {
    setLocationError('');
    setPoly((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.abs(last[0] - pt[0]) < 1e-6 && Math.abs(last[1] - pt[1]) < 1e-6) {
        return prev;
      }
      return [...prev, pt];
    });
  };

  const finishPolygon = () => {
    if (poly.length < 3) {
      setLocationError('Click at least 3 points on the map before finishing.');
      return;
    }
    if (hasSelfIntersection(poly)) {
      setLocationError('Drawn area edges cannot cross each other. Undo a point or redraw a simpler shape.');
      return;
    }
    setCircle(null);
    setLocationError('');
    onGeo({ polygon: JSON.stringify(poly) });
    setMode('pan');
  };

  const clearAll = () => {
    setCircle(null);
    setPoly([]);
    setMode('pan');
    setPlaceQuery('');
    setLocationError('');
    onClearGeo?.();
  };

  const locateAndSearch = () => {
    if (!navigator.geolocation) {
      setLocationError('Location is not supported by this browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    setPoly([]);
    setMode('pan');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = { lat: coords.latitude, lng: coords.longitude };
        setCurrentPosition(next);
        setCircle(next);
        setLocationError('');
        setLocating(false);
        focusRadius(next, radius);
        onGeo({ lat: next.lat, lng: next.lng, radius }, { clearCity: true });
      },
      (error) => {
        setLocating(false);
        setLocationError(
          error.code === 1
            ? 'Location permission was denied. Allow location access in your browser and try again.'
            : error.code === 3
              ? 'Finding your location timed out. Try again or use Radius on the map.'
              : 'Could not detect your location. Check your browser location settings.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  return (
    <div>
      {notice && <p className="map-hint">{notice}</p>}
      <form className="map-place-search" onSubmit={searchPlace}>
        <input
          type="search"
          aria-label="Search city, neighborhood, or landmark on map"
          placeholder="Search city, area, or landmark (e.g. Shirpur, Pune, Wakad)…"
          value={placeQuery}
          onChange={(e) => setPlaceQuery(e.target.value)}
        />
        <button type="submit" disabled={searchingPlace}>{searchingPlace ? 'Finding…' : 'Go'}</button>
      </form>
      <div className="filters">
        <button type="button" onClick={searchHere}>Search this area</button>
        <button type="button" className="alt icon-btn" onClick={locateAndSearch} disabled={locating}>
          <MapPin size={15} />
          <span>{locating ? 'Finding location…' : 'Near me'}</span>
        </button>
        <button
          type="button"
          className={mode === 'radius' ? '' : 'alt'}
          onClick={() => {
            setLocationError('');
            setPoly([]);
            setMode((current) => (current === 'radius' ? 'pan' : 'radius'));
          }}
        >
          Radius
        </button>
        <label className="radius-field" aria-label="Search radius in kilometers">
          <input
            type="number"
            value={radius}
            min="1"
            max="500"
            onChange={(e) => {
              const nextRadius = clamp(Number(e.target.value) || 1, 1, 500);
              setRadius(nextRadius);
              if (circle) {
                focusRadius(circle, nextRadius);
                onGeo({ lat: circle.lat, lng: circle.lng, radius: nextRadius });
              }
            }}
          />
          <span>km</span>
        </label>
        <button
          type="button"
          className={mode === 'draw' ? '' : 'alt'}
          onClick={() => {
            setLocationError('');
            setCircle(null);
            if (mode === 'draw') {
              setPoly([]);
              setMode('pan');
            } else {
              setPoly([]);
              setMode('draw');
            }
          }}
        >
          {mode === 'draw' ? 'Cancel draw' : 'Draw area'}
        </button>
        {mode === 'draw' && poly.length > 0 && (
          <button
            type="button"
            className="alt"
            onClick={() => {
              setLocationError('');
              setPoly((prev) => prev.slice(0, -1));
            }}
          >
            Undo
          </button>
        )}
        {mode === 'draw' && <button type="button" onClick={finishPolygon}>Finish</button>}
        {(hasGeo || circle || poly.length > 0) && (
          <button type="button" className="alt" onClick={clearAll}>Clear</button>
        )}
      </div>
      {mode === 'radius' && (
        <p className="map-hint">Click anywhere on the map to search within {radius} km of that point.</p>
      )}
      {mode === 'draw' && (
        <p className="map-hint">
          Click on the map to add boundary points ({poly.length} selected, minimum 3), then click Finish.
        </p>
      )}
      {locationError && <p className="map-error" role="alert">{locationError}</p>}
      <MapContainer center={[21.35, 74.88]} zoom={12} worldCopyJump>
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Ref setMap={setMap} />
        <FitMarkers items={items} hasGeo={hasGeo} />
        <Interactions mode={mode} onPick={applyRadius} onPoint={addPolygonPoint} />
        {circle && <Circle center={circle} radius={radius * 1000} />}
        {poly.map(([lng, lat], idx) => (
          <CircleMarker key={`${lng}-${lat}-${idx}`} center={[lat, lng]} radius={5} pathOptions={{ color: '#d95538', fillColor: '#fff', fillOpacity: 1, weight: 2 }} />
        ))}
        {poly.length === 2 && <Polyline positions={poly.map(([lng, lat]) => [lat, lng])} />}
        {poly.length >= 3 && <Polygon positions={poly.map(([lng, lat]) => [lat, lng])} />}
        {currentPosition && (
          <Marker position={[currentPosition.lat, currentPosition.lng]} icon={currentLocationIcon}>
            <Popup>You are here</Popup>
          </Marker>
        )}
        {items.map((p) => {
          const coordinates = p.location?.coordinates;
          if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
          const [lng, lat] = coordinates;
          if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return null;
          return (
            <Marker key={p._id} position={[Number(lat), Number(lng)]} icon={propertyIcon}>
              <Popup>
                <div className="map-popup">
                  <strong>{inr(p.price)}{p.listingType === 'rent' ? ' / mo' : ''}</strong>
                  <div>{p.title}</div>
                  <small>{p.bhk ? `${p.bhk} BHK · ` : ''}{p.locality ? `${p.locality}, ` : ''}{p.city}</small>
                  <div className="map-popup-links">
                    <Link href={`/property/${p._id}`}>View property</Link>
                    <a href={googleMapsLink(lat, lng)} target="_blank" rel="noopener noreferrer">Google Maps</a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
