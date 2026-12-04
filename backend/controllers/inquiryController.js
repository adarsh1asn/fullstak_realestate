const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const asyncHandler = require('../utils/asyncHandler');

exports.createInquiry = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.body.propertyId);
  if (!property) return res.status(404).json({ message: 'Property not found' });
  const inquiry = await Inquiry.create({
    property: property._id,
    from: req.user._id,
    to: property.owner,
    name: req.body.name || req.user.name,
    phone: req.body.phone,
    message: req.body.message,
  });
  res.status(201).json(inquiry);
});

exports.myInquiries = asyncHandler(async (req, res) => res.json(
  await Inquiry.find({ to: req.user._id })
    .populate('property', 'title')
    .populate('from', 'name email')
    .sort('-createdAt')
));
