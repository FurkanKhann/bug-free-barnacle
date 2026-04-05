const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/me', authMiddleware, userController.getCurrentUser);
router.get('/search', authMiddleware, userController.searchUsers);
router.post('/profile-photo', authMiddleware, upload.single('media'), userController.uploadProfilePhoto);
router.post('/:id/friend-request', authMiddleware, userController.sendFriendRequest);
router.post('/:id/friend-accept', authMiddleware, userController.acceptFriendRequest);
router.post('/:id/block', authMiddleware, userController.toggleBlockUser);

module.exports = router;
