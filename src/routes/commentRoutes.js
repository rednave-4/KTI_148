const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { requireAdmin } = require('../middleware/auth');

router.get('/:id/comments', commentController.getComments);
router.post('/:id/comments', commentController.createComment);
router.post('/:id/comments/:commentId/like', commentController.toggleLikeComment);
router.delete('/:id/comments/:commentId', requireAdmin, commentController.deleteComment);

module.exports = router;