const express = require('express');
const userController = require('../controllers/userController');
const { protect, rateLimiter } = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/uploadMiddleware');

const router = express.Router();
const limit = rateLimiter(100, 15 * 60 * 1000);

router.use(protect);
router.get('/profile', userController.getProfile);
router.patch('/update', limit, uploadAvatar, userController.updateProfile);
router.patch('/password', limit, userController.updatePassword);
router.delete('/account', limit, userController.deleteAccount);

module.exports = router;
