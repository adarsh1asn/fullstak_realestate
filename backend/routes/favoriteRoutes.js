const router = require('express').Router();
const favorites = require('../controllers/favoriteController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, favorites.listFavorites);
router.post('/:propertyId', protect, favorites.toggleFavorite);

module.exports = router;
