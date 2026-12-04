const router = require('express').Router();
const users = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.route('/saved-searches')
  .get(protect, users.listSavedSearches)
  .post(protect, users.createSavedSearch);
router.delete('/saved-searches/:id', protect, users.deleteSavedSearch);
router.route('/conversations')
  .get(protect, users.myConversations)
  .post(protect, users.startConversation);
router.get('/conversations/:id/messages', protect, users.getMessages);

module.exports = router;
