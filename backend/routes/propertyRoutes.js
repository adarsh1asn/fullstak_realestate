const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');
const properties = require('../controllers/propertyController');

const optionalAuth = (req, res, next) => (
  req.headers.authorization ? protect(req, res, next) : next()
);

router.get('/', properties.search);
router.get('/mine', protect, properties.mine);
router.get('/:id', optionalAuth, properties.getOne);
router.post('/', protect, restrictTo('owner', 'agent'), upload.array('images', 10), properties.create);
router.put('/:id', protect, restrictTo('owner', 'agent', 'admin'), properties.update);
router.delete('/:id', protect, properties.remove);
router.post('/:id/report', protect, properties.report);

module.exports = router;
