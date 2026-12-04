const mongoose = require('mongoose');
const s = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  lastMessage: String,
  lastMessageAt: Date,
}, { timestamps: true });
s.index({ participants: 1, property: 1 });
module.exports = mongoose.model('Conversation', s);
