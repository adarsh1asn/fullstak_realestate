process.env.USE_EMBEDDED_MONGO = 'true';
process.env.MONGO_DB_NAME = 'propfinder_test';
process.env.MONGO_DATA_DIR = require('path').join(require('os').tmpdir(), 'PropFinder-test-mongodb');
process.env.JWT_SECRET = 'test-secret';
process.env.CLIENT_URL = 'http://localhost:3000';

const test = require('node:test');
const assert = require('node:assert/strict');
const supertest = require('supertest');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/database');
const User = require('../models/User');
const Property = require('../models/Property');

let request;

test.before(async () => {
  await connectDB();
  await User.deleteMany({});
  await Property.deleteMany({});
  request = supertest(app);
});

test.after(async () => {
  await disconnectDB();
});

test('health and unauthenticated routes', async () => {
  const health = await request.get('/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);

  const mine = await request.get('/api/properties/mine');
  assert.equal(mine.status, 401);
});

test('owner can register, list, save, and receive an inquiry', async () => {
  const ownerResponse = await request.post('/api/auth/register').send({
    name: 'Test Owner',
    email: 'owner@test.local',
    password: 'password123',
    role: 'owner',
  });
  assert.equal(ownerResponse.status, 201);
  const ownerToken = ownerResponse.body.token;

  const buyerResponse = await request.post('/api/auth/register').send({
    name: 'Test Buyer',
    email: 'buyer@test.local',
    password: 'password123',
    role: 'buyer',
  });
  assert.equal(buyerResponse.status, 201);
  const buyerToken = buyerResponse.body.token;

  const createResponse = await request.post('/api/properties')
    .set('Authorization', `Bearer ${ownerToken}`)
    .field('title', 'Test two bedroom home')
    .field('listingType', 'sale')
    .field('propertyType', 'apartment')
    .field('price', '2500000')
    .field('bhk', '2')
    .field('areaSqft', '900')
    .field('city', 'Shirpur')
    .field('locality', 'Test Road')
    .field('lat', '21.3487')
    .field('lng', '74.8808');
  assert.equal(createResponse.status, 201);
  const propertyId = createResponse.body._id;

  const approveResponse = await request.put(`/api/properties/${propertyId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ title: 'Test two bedroom home' });
  assert.equal(approveResponse.status, 200);
  await Property.updateOne({ _id: propertyId }, { status: 'approved' });

  const searchResponse = await request.get('/api/properties').query({ city: 'Shirpur', listingType: 'sale' });
  assert.equal(searchResponse.status, 200);
  assert.equal(searchResponse.body.total, 1);

  const favoriteResponse = await request.post(`/api/favorites/${propertyId}`)
    .set('Authorization', `Bearer ${buyerToken}`);
  assert.equal(favoriteResponse.status, 200);
  assert.equal(favoriteResponse.body.saved, true);

  const inquiryResponse = await request.post('/api/inquiries')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ propertyId, phone: '9999999999', message: 'Is this property available?' });
  assert.equal(inquiryResponse.status, 201);

  const ownerInquiries = await request.get('/api/inquiries')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(ownerInquiries.status, 200);
  assert.equal(ownerInquiries.body.length, 1);

  const boundsResponse = await request.get('/api/properties').query({ bounds: '74.85,21.30,74.92,21.38' });
  assert.equal(boundsResponse.status, 200);
  assert.equal(boundsResponse.body.total, 1);

  const radiusResponse = await request.get('/api/properties').query({ lat: '21.3487', lng: '74.8808', radius: '5' });
  assert.equal(radiusResponse.status, 200);
  assert.equal(radiusResponse.body.total, 1);

  const polygonResponse = await request.get('/api/properties').query({
    polygon: JSON.stringify([[74.85, 21.30], [74.92, 21.30], [74.92, 21.38], [74.85, 21.38]]),
  });
  assert.equal(polygonResponse.status, 200);
  assert.equal(polygonResponse.body.total, 1);

  const localityResponse = await request.get('/api/properties').query({ city: 'Test Road' });
  assert.equal(localityResponse.status, 200);
  assert.equal(localityResponse.body.total, 1);

  const invalidPolygon = await request.get('/api/properties').query({
    polygon: JSON.stringify([[74.87, 21.34], [74.90, 21.36], [74.87, 21.36], [74.90, 21.34]]),
  });
  assert.equal(invalidPolygon.status, 400);

  const invalidId = await request.get('/api/properties/not-a-valid-id');
  assert.equal(invalidId.status, 404);
});
