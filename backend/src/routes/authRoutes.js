const express = require('express');
const authController = require('../controllers/authController');
const { protect, rateLimiter } = require('../middleware/authMiddleware');

const router = express.Router();
const limit = rateLimiter(Number(process.env.AUTH_RATE) || 60, 15 * 60 * 1000);

router.post('/register', limit, authController.register);
router.post('/login', limit, authController.login);
router.post('/refresh-token', limit, authController.refreshToken);
router.get('/me', protect, authController.getCurrentUser);
router.post('/logout', protect, authController.logout);

module.exports = router;
