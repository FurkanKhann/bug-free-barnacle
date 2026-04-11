const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.post('/', authMiddleware, upload.single('media'), postController.createPost);
router.get('/nearby', authMiddleware, postController.getNearbyPosts);
router.put('/:id/like', authMiddleware, postController.likePost);
router.post('/:id/comment', authMiddleware, postController.commentPost);
router.post('/:id/view', authMiddleware, postController.viewPost);
router.delete('/:id', authMiddleware, postController.deletePost);

module.exports = router;
