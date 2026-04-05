const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.post('/register', authController.register);
router.post('/login', authController.login);

// Example protected route for verifying token
router.get('/me', authMiddleware, (req, res) => {
  res.json({ userId: req.user });
});

module.exports = router;
