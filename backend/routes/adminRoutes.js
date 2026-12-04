const router = require('express').Router();
const admin = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

router.use(protect, restrictTo('admin'));
router.get('/stats', admin.stats);
router.get('/properties/pending', admin.pending);
router.patch('/properties/:id/review', admin.review);
router.get('/users', admin.users);
router.patch('/users/:id', admin.updateUser);

module.exports = router;
