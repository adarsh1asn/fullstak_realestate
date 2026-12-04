export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function googleMapsLink(lat, lng) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

function orientation(p, q, r) {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-12) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(p, q, r) {
  return q[0] <= Math.max(p[0], r[0]) + 1e-12
    && q[0] >= Math.min(p[0], r[0]) - 1e-12
    && q[1] <= Math.max(p[1], r[1]) + 1e-12
    && q[1] >= Math.min(p[1], r[1]) - 1e-12;
}

function segmentsIntersect(p1, q1, p2, q2) {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

export function hasSelfIntersection(points) {
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const a1 = points[i];
    const a2 = points[(i + 1) % n];
    for (let j = i + 1; j < n; j += 1) {
      if (j === i || (j + 1) % n === i || (i + 1) % n === j) continue;
      const b1 = points[j];
      const b2 = points[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

let googleMapsPromise = null;

/**
 * Loads the Google Maps JavaScript API (with Places & Geometry) once per page.
 * Rejects if the key fails authentication or the script fails to load.
 */
export function loadGoogleMaps(apiKey) {
  if (typeof window === 'undefined' || !apiKey) {
    return Promise.reject(new Error('Google Maps API key not configured'));
  }
  if (window.google?.maps?.places) {
    return Promise.resolve(window.google.maps);
  }
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      googleMapsPromise = null;
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
      reject(new Error('Google Maps authentication failed'));
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places,geometry`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else {
        googleMapsPromise = null;
        reject(new Error('Google Maps failed to initialize'));
      }
    };
    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error('Could not load Google Maps script'));
    };
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export async function geocodeWithNominatim(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Location lookup failed');
  const results = await response.json();
  if (!Array.isArray(results) || !results.length) {
    throw new Error(`Could not find "${query}" on the map.`);
  }
  const hit = results[0];
  const lat = Number(hit.lat);
  const lng = Number(hit.lon);
  const bbox = Array.isArray(hit.boundingbox) && hit.boundingbox.length === 4
    ? hit.boundingbox.map(Number) // [south, north, west, east]
    : null;
  return { lat, lng, label: hit.display_name, bbox };
}
