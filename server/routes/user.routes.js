const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/me', authMiddleware, userController.getCurrentUser);
router.put('/me', authMiddleware, userController.updateProfile);
router.get('/search', authMiddleware, userController.searchUsers);
router.get('/:id/profile', authMiddleware, userController.getUserProfile);
router.post('/profile-photo', authMiddleware, upload.single('media'), userController.uploadProfilePhoto);
router.post('/:id/friend-request', authMiddleware, userController.sendFriendRequest);
router.post('/:id/friend-accept', authMiddleware, userController.acceptFriendRequest);
router.post('/:id/block', authMiddleware, userController.toggleBlockUser);
router.post('/:id/unfriend', authMiddleware, userController.unfriendUser);

module.exports = router;
