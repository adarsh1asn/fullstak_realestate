const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/properties', require('./propertyRoutes'));
router.use('/favorites', require('./favoriteRoutes'));
router.use('/inquiries', require('./inquiryRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/', require('./userRoutes'));

module.exports = router;
