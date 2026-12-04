const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: String,
  filters: {
    city: String, listingType: String, propertyType: String,
    minPrice: Number, maxPrice: Number, bhk: [Number],
  },
  emailAlerts: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('SavedSearch', s);
