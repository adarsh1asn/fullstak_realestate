const crypto = require('crypto');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const asyncHandler = require('../utils/asyncHandler');
const { buildFilter, buildSort } = require('../utils/searchQuery');
const { processAndUpload } = require('../utils/images');
const { cacheGet, cacheSet, cacheClear } = require('../config/redis');

const makeFingerprint = (b) => crypto.createHash('sha1')
  .update([b.city?.trim().toLowerCase(), Number(b.lng).toFixed(4), Number(b.lat).toFixed(4), b.bhk, b.listingType, b.propertyType].join('|'))
  .digest('hex');

const parseOptionalNumber = (value) => (
  value !== undefined && value !== null && String(value).trim() !== '' ? Number(value) : undefined
);

// POST /api/properties  (owner | agent)
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  const required = ['title', 'listingType', 'propertyType', 'price', 'city', 'lat', 'lng'];
  const missing = required.filter((key) => b[key] === undefined || b[key] === null || String(b[key]).trim() === '');
  if (missing.length) return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
  const price = Number(b.price);
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  const bhk = parseOptionalNumber(b.bhk);
  const areaSqft = parseOptionalNumber(b.areaSqft);
  if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Enter a valid price' });
  if (bhk !== undefined && (!Number.isFinite(bhk) || bhk < 0)) return res.status(400).json({ message: 'Enter a valid BHK value' });
  if (areaSqft !== undefined && (!Number.isFinite(areaSqft) || areaSqft < 0)) return res.status(400).json({ message: 'Enter a valid area' });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ message: 'Enter a valid latitude and longitude' });
  }
  const fingerprint = makeFingerprint(b);
  const duplicate = await Property.findOne({ fingerprint, status: { $ne: 'rejected' } });
  if (duplicate) return res.status(409).json({ message: 'A similar listing already exists at this location', duplicateId: duplicate._id });

  const images = await processAndUpload(req.files);
  const property = await Property.create({
    owner: req.user._id,
    title: String(b.title).trim(),
    description: b.description,
    listingType: b.listingType,
    propertyType: b.propertyType,
    price,
    bhk,
    areaSqft,
    amenities: b.amenities ? String(b.amenities).split(',').map((s) => s.trim()).filter(Boolean) : [],
    city: String(b.city).trim(),
    locality: b.locality,
    address: b.address,
    virtualTourUrl: b.virtualTourUrl,
    location: { type: 'Point', coordinates: [lng, lat] },
    images,
    fingerprint,
    priceHistory: [{ price }],
  });
  res.status(201).json(property); // status = pending until admin approves
});

// GET /api/properties — search, filters, geo, pagination
exports.search = asyncHandler(async (req, res) => {
  const cacheKey = `search:${JSON.stringify(req.query)}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json(cached);

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 12);
  const filter = buildFilter(req.query);
  const hasText = Boolean(req.query.q && String(req.query.q).trim());
  const sort = buildSort(req.query.sort, hasText);
  const projection = hasText ? { score: { $meta: 'textScore' } } : {};

  const [items, total] = await Promise.all([
    Property.find(filter, projection).sort(sort).skip((page - 1) * limit).limit(limit)
      .select('title price bhk areaSqft city locality listingType propertyType images location createdAt owner')
      .populate('owner', 'name verifiedAgent').lean(),
    Property.countDocuments(filter),
  ]);
  const payload = { items, page, pages: Math.ceil(total / limit), total };
  await cacheSet(cacheKey, payload, 60);
  res.json(payload);
});

// GET /api/properties/:id
exports.getOne = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Not found' });
  const p = await Property.findById(req.params.id).populate('owner', 'name phone agency verifiedAgent');
  if (!p) return res.status(404).json({ message: 'Not found' });
  const isOwnerOrAdmin = req.user && (String(p.owner._id) === String(req.user._id) || req.user.role === 'admin');
  if (p.status !== 'approved' && !isOwnerOrAdmin) return res.status(404).json({ message: 'Not found' });
  res.json(p);
});

// GET /api/properties/mine
exports.mine = asyncHandler(async (req, res) => res.json(await Property.find({ owner: req.user._id }).sort('-createdAt')));

// PUT /api/properties/:id
exports.update = asyncHandler(async (req, res) => {
  const p = await Property.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Not found' });
  if (String(p.owner) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  const allowed = ['title', 'description', 'price', 'bhk', 'areaSqft', 'amenities', 'virtualTourUrl', 'locality', 'address'];
  allowed.forEach((k) => { if (req.body[k] !== undefined) p[k] = req.body[k]; });
  if (req.body.price && Number(req.body.price) !== p.priceHistory.at(-1)?.price) p.priceHistory.push({ price: Number(req.body.price) });
  if (req.user.role !== 'admin') p.status = 'pending'; // edits go back for re-approval
  await p.save();
  await cacheClear('search:');
  res.json(p);
});

// DELETE /api/properties/:id
exports.remove = asyncHandler(async (req, res) => {
  const p = await Property.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Not found' });
  if (String(p.owner) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  await p.deleteOne();
  await cacheClear('search:');
  res.json({ message: 'Deleted' });
});

// POST /api/properties/:id/report
exports.report = asyncHandler(async (req, res) => {
  const p = await Property.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Not found' });
  if (p.reports.some((r) => String(r.user) === String(req.user._id))) return res.status(409).json({ message: 'Already reported' });
  p.reports.push({ user: req.user._id, reason: req.body.reason });
  if (p.reports.length >= 3) p.status = 'flagged'; // auto-hide until admin reviews
  await p.save();
  await cacheClear('search:');
  res.json({ message: 'Reported' });
});
