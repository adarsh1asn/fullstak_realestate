const SavedSearch = require('../models/SavedSearch');
const Property = require('../models/Property');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const asyncHandler = require('../utils/asyncHandler');

exports.createSavedSearch = asyncHandler(async (req, res) =>
  res.status(201).json(await SavedSearch.create({
    user: req.user._id,
    name: req.body.name,
    filters: req.body.filters,
    emailAlerts: req.body.emailAlerts ?? true,
  }))
);

exports.listSavedSearches = asyncHandler(async (req, res) =>
  res.json(await SavedSearch.find({ user: req.user._id }))
);

exports.deleteSavedSearch = asyncHandler(async (req, res) => {
  await SavedSearch.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ message: 'Deleted' });
});

exports.startConversation = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.body.propertyId);
  if (!property) return res.status(404).json({ message: 'Property not found' });
  if (String(property.owner) === String(req.user._id)) {
    return res.status(400).json({ message: 'Cannot chat with yourself' });
  }
  let conversation = await Conversation.findOne({
    property: property._id,
    participants: { $all: [req.user._id, property.owner] },
  });
  if (!conversation) {
    conversation = await Conversation.create({ property: property._id, participants: [req.user._id, property.owner] });
  }
  res.json(conversation);
});

exports.myConversations = asyncHandler(async (req, res) =>
  res.json(await Conversation.find({ participants: req.user._id })
    .populate('property', 'title images')
    .populate('participants', 'name')
    .sort('-lastMessageAt'))
);

exports.getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.user._id });
  if (!conversation) return res.status(403).json({ message: 'Forbidden' });
  res.json(await Message.find({ conversation: conversation._id }).sort('createdAt').limit(200));
});
