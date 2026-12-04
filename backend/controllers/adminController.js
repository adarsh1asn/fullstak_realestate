const Property = require('../models/Property');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { cacheClear } = require('../config/redis');

exports.pending = asyncHandler(async (req, res) =>
  res.json(await Property.find({ status: { $in: ['pending', 'flagged'] } }).populate('owner', 'name email').sort('createdAt')));

exports.review = asyncHandler(async (req, res) => {
  const { action, reason } = req.body; // approve | reject
  const p = await Property.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Not found' });
  if (action === 'approve') { p.status = 'approved'; p.rejectionReason = undefined; p.alertsSent = false; }
  else if (action === 'reject') { p.status = 'rejected'; p.rejectionReason = reason; }
  else return res.status(400).json({ message: 'action must be approve or reject' });
  await p.save();
  await cacheClear('search:');
  res.json(p);
});

exports.users = asyncHandler(async (req, res) => res.json(await User.find().sort('-createdAt')));

exports.updateUser = asyncHandler(async (req, res) => {
  const { blocked, verifiedAgent } = req.body;
  const u = await User.findByIdAndUpdate(req.params.id, { ...(blocked !== undefined && { blocked }), ...(verifiedAgent !== undefined && { verifiedAgent }) }, { new: true });
  res.json(u);
});

exports.stats = asyncHandler(async (req, res) => {
  const [users, properties, pending] = await Promise.all([User.countDocuments(), Property.countDocuments(), Property.countDocuments({ status: 'pending' })]);
  res.json({ users, properties, pending });
});
