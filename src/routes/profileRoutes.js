const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { requireAdmin } = require('../middleware/auth');

router.get('/', profileController.getProfile);
router.put('/admin', requireAdmin, profileController.updateProfile);

module.exports = router;