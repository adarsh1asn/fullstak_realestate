// Turns request query params into a MongoDB filter + sort.
const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const samePoint = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;

function onSegment(p, q, r) {
  return q[0] <= Math.max(p[0], r[0]) + 1e-12
    && q[0] >= Math.min(p[0], r[0]) - 1e-12
    && q[1] <= Math.max(p[1], r[1]) + 1e-12
    && q[1] >= Math.min(p[1], r[1]) - 1e-12;
}

function orientation(p, q, r) {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-12) return 0;
  return val > 0 ? 1 : 2;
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

function hasSelfIntersection(openPoints) {
  const n = openPoints.length;
  for (let i = 0; i < n; i += 1) {
    const a1 = openPoints[i];
    const a2 = openPoints[(i + 1) % n];
    for (let j = i + 1; j < n; j += 1) {
      if (j === i || (j + 1) % n === i || (i + 1) % n === j) continue;
      const b1 = openPoints[j];
      const b2 = openPoints[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

function polygonAreaSigned(openPoints) {
  let area = 0;
  for (let i = 0; i < openPoints.length; i += 1) {
    const [x1, y1] = openPoints[i];
    const [x2, y2] = openPoints[(i + 1) % openPoints.length];
    area += (x1 * y2) - (x2 * y1);
  }
  return area / 2;
}

exports.buildFilter = (q = {}) => {
  const f = { status: 'approved' };
  const cityTerm = q.city ? String(q.city).trim() : '';
  if (cityTerm) {
    const rx = new RegExp(escapeRx(cityTerm), 'i');
    f.$or = [{ city: rx }, { locality: rx }, { address: rx }];
  }
  if (q.listingType) f.listingType = q.listingType;
  if (q.propertyType) f.propertyType = { $in: String(q.propertyType).split(',').filter(Boolean) };
  if (q.bhk) {
    const bhks = String(q.bhk).split(',').map(Number).filter(Number.isFinite);
    if (bhks.length) f.bhk = { $in: bhks };
  }
  if (q.minPrice || q.maxPrice) {
    const min = q.minPrice !== undefined && q.minPrice !== '' ? Number(q.minPrice) : undefined;
    const max = q.maxPrice !== undefined && q.maxPrice !== '' ? Number(q.maxPrice) : undefined;
    if (Number.isFinite(min) || Number.isFinite(max)) {
      f.price = {};
      if (Number.isFinite(min)) f.price.$gte = min;
      if (Number.isFinite(max)) f.price.$lte = max;
    }
  }
  if (q.amenities) f.amenities = { $all: String(q.amenities).split(',').map((s) => s.trim()).filter(Boolean) };
  const textQuery = q.q ? String(q.q).trim() : '';
  if (textQuery) f.$text = { $search: textQuery };

  // $geoWithin lets us combine geo filters with arbitrary sorts
  if (q.bounds) {                                  // "swLng,swLat,neLng,neLat"
    const parts = String(q.bounds).split(',').map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const swLng = Math.max(-180, Math.min(180, parts[0]));
      const swLat = Math.max(-90, Math.min(90, parts[1]));
      const neLng = Math.max(-180, Math.min(180, parts[2]));
      const neLat = Math.max(-90, Math.min(90, parts[3]));
      if (swLng < neLng && swLat < neLat) {
        f.location = { $geoWithin: { $box: [[swLng, swLat], [neLng, neLat]] } };
      }
    }
  } else if (q.lat !== undefined && q.lng !== undefined && q.radius !== undefined) { // radius in km
    const lat = Number(q.lat);
    const lng = Number(q.lng);
    const radius = Number(q.radius);
    if (
      Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(radius)
      && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && radius > 0
    ) {
      f.location = { $geoWithin: { $centerSphere: [[lng, lat], radius / 6378.1] } };
    }
  } else if (q.polygon) {                          // JSON [[lng,lat],...] drawn on the map
    let parsed;
    try {
      parsed = JSON.parse(q.polygon);
    } catch {
      const err = new Error('Invalid search area polygon');
      err.status = 400;
      throw err;
    }
    const validShape = Array.isArray(parsed) && parsed.length >= 3 && parsed.every((point) =>
      Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
      && point[0] >= -180 && point[0] <= 180 && point[1] >= -90 && point[1] <= 90
    );
    if (!validShape) {
      const err = new Error('Search area polygon must have at least 3 valid coordinates');
      err.status = 400;
      throw err;
    }
    const open = [];
    for (const pt of parsed) {
      if (!open.length || !samePoint(open[open.length - 1], pt)) open.push([pt[0], pt[1]]);
    }
    if (open.length > 1 && samePoint(open[0], open[open.length - 1])) open.pop();
    if (open.length < 3) {
      const err = new Error('Draw an area with at least 3 distinct points');
      err.status = 400;
      throw err;
    }
    if (hasSelfIntersection(open)) {
      const err = new Error('Drawn area edges cannot cross each other. Please draw a simpler shape.');
      err.status = 400;
      throw err;
    }
    if (Math.abs(polygonAreaSigned(open)) < 1e-12) {
      const err = new Error('Draw an area covering a valid region');
      err.status = 400;
      throw err;
    }
    const ring = [...open, open[0]];
    f.location = { $geoWithin: { $geometry: { type: 'Polygon', coordinates: [ring] } } };
  }
  return f;
};

exports.buildSort = (sort, hasText) => {
  switch (sort) {
    case 'price_asc': return { price: 1 };
    case 'price_desc': return { price: -1 };
    case 'relevance': return hasText ? { score: { $meta: 'textScore' } } : { createdAt: -1 };
    default: return { createdAt: -1 };
  }
};
