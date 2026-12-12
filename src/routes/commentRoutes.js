const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');

router.get('/:id/comments', commentController.getComments);
router.post('/:id/comments', commentController.createComment);

module.exports = router;