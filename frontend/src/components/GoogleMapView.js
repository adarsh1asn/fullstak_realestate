'use client';
import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { inr } from '../services/api';
import { clamp, googleMapsLink, hasSelfIntersection, loadGoogleMaps } from '../utils/geoUtils';

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export default function GoogleMapView({ apiKey, items, geo = {}, autoNearMe = false, onGeo, onClearGeo, onFallback }) {
  const router = useRouter();
  const mapContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const mapRef = useRef(null);
  const mapsApiRef = useRef(null);
  const infoWindowRef = useRef(null);
  const propertyMarkersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const circleOverlayRef = useRef(null);
  const polyOverlayRef = useRef(null);
  const vertexMarkersRef = useRef([]);

  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState('pan');
  const [radius, setRadius] = useState(10);
  const [circleCenter, setCircleCenter] = useState(null);
  const [poly, setPoly] = useState([]);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [placeQuery, setPlaceQuery] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const hasGeo = Object.keys(geo || {}).length > 0;
  const modeRef = useRef(mode);
  const radiusRef = useRef(radius);
  modeRef.current = mode;
  radiusRef.current = radius;

  const focusRadius = (center, radiusKm) => {
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!maps || !map || !center) return;
    const tempCircle = new maps.Circle({ center, radius: radiusKm * 1000 });
    const bounds = tempCircle.getBounds();
    if (bounds) map.fitBounds(bounds);
  };

  useEffect(() => {
    let active = true;
    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (!active || !mapContainerRef.current) return;
        mapsApiRef.current = maps;
        const map = new maps.Map(mapContainerRef.current, {
          center: { lat: 21.35, lng: 74.88 },
          zoom: 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapRef.current = map;
        infoWindowRef.current = new maps.InfoWindow();

        map.addListener('click', (event) => {
          if (!event.latLng) return;
          const lat = event.latLng.lat();
          const lng = event.latLng.lng();
          if (modeRef.current === 'radius') {
            const center = { lat, lng };
            setPoly([]);
            setCircleCenter(center);
            setLocationError('');
            setMode('pan');
            focusRadius(center, radiusRef.current);
            onGeo({ lat, lng, radius: radiusRef.current });
          } else if (modeRef.current === 'draw') {
            setLocationError('');
            setPoly((prev) => {
              const last = prev[prev.length - 1];
              if (last && Math.abs(last[0] - lng) < 1e-6 && Math.abs(last[1] - lat) < 1e-6) return prev;
              return [...prev, [lng, lat]];
            });
          }
        });

        if (searchInputRef.current && maps.places?.Autocomplete) {
          const autocomplete = new maps.places.Autocomplete(searchInputRef.current, {
            fields: ['geometry', 'name', 'formatted_address'],
          });
          autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace();
            const loc = place?.geometry?.location;
            if (!loc) return;
            setPlaceQuery(place.formatted_address || place.name || '');
            setCircleCenter(null);
            setPoly([]);
            setMode('pan');
            setLocationError('');
            if (place.geometry.viewport) {
              map.fitBounds(place.geometry.viewport);
              const ne = place.geometry.viewport.getNorthEast();
              const sw = place.geometry.viewport.getSouthWest();
              onGeo({
                bounds: [
                  clamp(sw.lng(), -180, 180),
                  clamp(sw.lat(), -90, 90),
                  clamp(ne.lng(), -180, 180),
                  clamp(ne.lat(), -90, 90),
                ].join(','),
              }, { clearCity: true });
            } else {
              const center = { lat: loc.lat(), lng: loc.lng() };
              setCircleCenter(center);
              focusRadius(center, radiusRef.current);
              onGeo({ lat: center.lat, lng: center.lng, radius: radiusRef.current }, { clearCity: true });
            }
          });
        }

        setReady(true);
      })
      .catch((err) => {
        if (!active) return;
        onFallback?.(err.message || 'Google Maps unavailable');
      });

    return () => {
      active = false;
      propertyMarkersRef.current.forEach((m) => m.setMap(null));
      propertyMarkersRef.current = [];
      userMarkerRef.current?.setMap(null);
      circleOverlayRef.current?.setMap(null);
      polyOverlayRef.current?.setMap(null);
      vertexMarkersRef.current.forEach((m) => m.setMap(null));
      infoWindowRef.current?.close();
    };
  }, [apiKey]);

  // Trigger Near Me automatically if opened with ?nearMe=1
  useEffect(() => {
    if (autoNearMe && ready && !autoTriggered) {
      setAutoTriggered(true);
      locateAndSearch();
    }
  }, [autoNearMe, ready, autoTriggered]);

  // Clear local overlays when Explorer clears geo
  useEffect(() => {
    if (!hasGeo) {
      setCircleCenter(null);
      setPoly([]);
      setMode('pan');
      setLocationError('');
    }
  }, [hasGeo]);

  // Update cursor during draw/radius modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setOptions({ draggableCursor: mode === 'radius' || mode === 'draw' ? 'crosshair' : null });
  }, [mode, ready]);

  // Sync property markers and auto-fit when no geo filter is active
  useEffect(() => {
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!ready || !maps || !map) return;

    propertyMarkersRef.current.forEach((marker) => marker.setMap(null));
    propertyMarkersRef.current = [];

    const bounds = new maps.LatLngBounds();
    let count = 0;

    items.forEach((p) => {
      const coords = p.location?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) return;
      const lat = Number(coords[1]);
      const lng = Number(coords[0]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const position = { lat, lng };
      bounds.extend(position);
      count += 1;

      const marker = new maps.Marker({
        position,
        map,
        title: p.title,
      });

      marker.addListener('click', () => {
        const container = document.createElement('div');
        container.className = 'map-popup';
        const priceText = `${inr(p.price)}${p.listingType === 'rent' ? ' / mo' : ''}`;
        const meta = [p.bhk ? `${p.bhk} BHK` : null, [p.locality, p.city].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
        container.innerHTML = `
          <strong>${escapeHtml(priceText)}</strong>
          <div>${escapeHtml(p.title)}</div>
          <small>${escapeHtml(meta)}</small>
          <div class="map-popup-links">
            <a href="/property/${encodeURIComponent(p._id)}" data-prop-link="1">View property</a>
            <a href="${googleMapsLink(lat, lng)}" target="_blank" rel="noopener noreferrer">Google Maps</a>
          </div>
        `;
        const linkEl = container.querySelector('[data-prop-link="1"]');
        linkEl?.addEventListener('click', (e) => {
          e.preventDefault();
          router.push(`/property/${p._id}`);
        });
        infoWindowRef.current?.setContent(container);
        infoWindowRef.current?.open({ anchor: marker, map });
      });

      propertyMarkersRef.current.push(marker);
    });

    if (!hasGeo && count > 0) {
      if (count === 1) {
        map.setCenter(bounds.getCenter());
        map.setZoom(14);
      } else {
        map.fitBounds(bounds, 40);
      }
    }
  }, [items, hasGeo, ready, router]);

  // Sync circle overlay
  useEffect(() => {
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!ready || !maps || !map) return;

    circleOverlayRef.current?.setMap(null);
    circleOverlayRef.current = null;
    if (!circleCenter) return;

    circleOverlayRef.current = new maps.Circle({
      map,
      center: circleCenter,
      radius: radius * 1000,
      strokeColor: '#d95538',
      strokeOpacity: 0.9,
      strokeWeight: 2,
      fillColor: '#ed6849',
      fillOpacity: 0.15,
      clickable: false,
    });
  }, [circleCenter, radius, ready]);

  // Sync polygon + vertex markers
  useEffect(() => {
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!ready || !maps || !map) return;

    polyOverlayRef.current?.setMap(null);
    polyOverlayRef.current = null;
    vertexMarkersRef.current.forEach((m) => m.setMap(null));
    vertexMarkersRef.current = [];

    if (!poly.length) return;
    const path = poly.map(([lng, lat]) => ({ lat, lng }));

    vertexMarkersRef.current = path.map((pt) => new maps.Marker({
      position: pt,
      map,
      clickable: false,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 5,
        fillColor: '#ffffff',
        fillOpacity: 1,
        strokeColor: '#d95538',
        strokeWeight: 2,
      },
    }));

    if (path.length === 2) {
      polyOverlayRef.current = new maps.Polyline({
        map,
        path,
        strokeColor: '#d95538',
        strokeWeight: 2,
        clickable: false,
      });
    } else if (path.length >= 3) {
      polyOverlayRef.current = new maps.Polygon({
        map,
        paths: path,
        strokeColor: '#d95538',
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: '#ed6849',
        fillOpacity: 0.15,
        clickable: false,
      });
    }
  }, [poly, ready]);

  // Sync user current position marker
  useEffect(() => {
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!ready || !maps || !map) return;

    userMarkerRef.current?.setMap(null);
    userMarkerRef.current = null;
    if (!currentPosition) return;

    userMarkerRef.current = new maps.Marker({
      position: currentPosition,
      map,
      title: 'You are here',
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: '#2d7ff9',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
      },
    });
  }, [currentPosition, ready]);

  const searchPlace = (e) => {
    e.preventDefault();
    const q = placeQuery.trim();
    const maps = mapsApiRef.current;
    const map = mapRef.current;
    if (!q || !maps || !map) return;

    const geocoder = new maps.Geocoder();
    geocoder.geocode({ address: q }, (results, status) => {
      if (status !== 'OK' || !results?.length) {
        setLocationError(`Could not find "${q}" on Google Maps.`);
        return;
      }
      const best = results[0];
      setCircleCenter(null);
      setPoly([]);
      setMode('pan');
      setLocationError('');
      if (best.geometry.viewport) {
        map.fitBounds(best.geometry.viewport);
        const ne = best.geometry.viewport.getNorthEast();
        const sw = best.geometry.viewport.getSouthWest();
        onGeo({
          bounds: [
            clamp(sw.lng(), -180, 180),
            clamp(sw.lat(), -90, 90),
            clamp(ne.lng(), -180, 180),
            clamp(ne.lat(), -90, 90),
          ].join(','),
        }, { clearCity: true });
      } else {
        const center = { lat: best.geometry.location.lat(), lng: best.geometry.location.lng() };
        setCircleCenter(center);
        focusRadius(center, radius);
        onGeo({ lat: center.lat, lng: center.lng, radius }, { clearCity: true });
      }
    });
  };

  const searchHere = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = map.getBounds();
    if (!bounds) {
      setLocationError('The map is still loading. Please try again.');
      return;
    }
    setCircleCenter(null);
    setPoly([]);
    setMode('pan');
    const sw = bounds.getSouthWest();
    const ne = bounds.getNorthEast();
    const west = clamp(sw.lng(), -180, 180);
    const south = clamp(sw.lat(), -90, 90);
    const east = clamp(ne.lng(), -180, 180);
    const north = clamp(ne.lat(), -90, 90);
    if (west >= east || south >= north) {
      setLocationError('Zoom in slightly to search a valid map area.');
      return;
    }
    setLocationError('');
    onGeo({ bounds: [west, south, east, north].join(',') });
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
    setCircleCenter(null);
    setLocationError('');
    onGeo({ polygon: JSON.stringify(poly) });
    setMode('pan');
  };

  const clearAll = () => {
    setCircleCenter(null);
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
        setCircleCenter(next);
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
      <form className="map-place-search" onSubmit={searchPlace}>
        <input
          ref={searchInputRef}
          type="search"
          aria-label="Search location on Google Maps"
          placeholder="Search city, area, or landmark on Google Maps…"
          value={placeQuery}
          onChange={(e) => setPlaceQuery(e.target.value)}
        />
        <button type="submit">Go</button>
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
              if (circleCenter) {
                focusRadius(circleCenter, nextRadius);
                onGeo({ lat: circleCenter.lat, lng: circleCenter.lng, radius: nextRadius });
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
            setCircleCenter(null);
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
        {(hasGeo || circleCenter || poly.length > 0) && (
          <button type="button" className="alt" onClick={clearAll}>Clear</button>
        )}
      </div>
      {mode === 'radius' && (
        <p className="map-hint">Click anywhere on Google Maps to search within {radius} km of that point.</p>
      )}
      {mode === 'draw' && (
        <p className="map-hint">
          Click on Google Maps to add boundary points ({poly.length} selected, minimum 3), then click Finish.
        </p>
      )}
      {locationError && <p className="map-error" role="alert">{locationError}</p>}
      <div ref={mapContainerRef} className="google-map-canvas" />
    </div>
  );
}
