const router = require('express').Router();
const inquiries = require('../controllers/inquiryController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, inquiries.myInquiries);
router.post('/', protect, inquiries.createInquiry);

module.exports = router;
