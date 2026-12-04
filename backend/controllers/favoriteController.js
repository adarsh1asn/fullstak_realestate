const Favorite = require('../models/Favorite');
const asyncHandler = require('../utils/asyncHandler');

exports.toggleFavorite = asyncHandler(async (req, res) => {
  const query = { user: req.user._id, property: req.params.propertyId };
  const favorite = await Favorite.findOne(query);
  if (favorite) {
    await favorite.deleteOne();
    return res.json({ saved: false });
  }
  await Favorite.create(query);
  res.json({ saved: true });
});

exports.listFavorites = asyncHandler(async (req, res) => res.json(
  await Favorite.find({ user: req.user._id })
    .populate('property', 'title price city locality images bhk listingType status')
    .sort('-createdAt')
));
