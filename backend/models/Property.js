const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: String,
  listingType: { type: String, enum: ['sale', 'rent'], required: true },
  propertyType: { type: String, enum: ['apartment', 'house', 'villa', 'plot', 'commercial'], required: true },
  price: { type: Number, required: true, min: 0 },
  bhk: { type: Number, min: 0 },
  areaSqft: Number,
  amenities: [String],
  city: { type: String, required: true, index: true },
  locality: String,
  address: String,
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  images: [{ url: String, thumbUrl: String }],
  virtualTourUrl: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'flagged'], default: 'pending', index: true },
  rejectionReason: String,
  priceHistory: [{ price: Number, date: { type: Date, default: Date.now } }],
  reports: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, reason: String, date: { type: Date, default: Date.now } }],
  fingerprint: { type: String, index: true },   // duplicate detection
  alertsSent: { type: Boolean, default: false }, // used by the alert cron job
}, { timestamps: true });

propertySchema.index({ location: '2dsphere' });
propertySchema.index({ title: 'text', description: 'text', locality: 'text', address: 'text' }, { weights: { title: 5, locality: 3, address: 2, description: 1 } });
propertySchema.index({ status: 1, city: 1, listingType: 1, price: 1, bhk: 1 });

module.exports = mongoose.model('Property', propertySchema);
