const express = require('express');
const router = express.Router();
const announcementController = require('../controllers/announcementController');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/search/global', announcementController.globalSearch);

router.get('/', announcementController.getPublicAnnouncements);

router.get('/admin/list', requireAdmin, announcementController.getAdminAnnouncements);
router.get('/admin/stats', requireAdmin, announcementController.getAdminStats);
router.get('/admin/export', requireAdmin, announcementController.exportCSV);
router.post('/admin/bulk', requireAdmin, announcementController.bulkAction);
router.post('/admin/bulk-clone', requireAdmin, announcementController.bulkClone);
router.post('/admin', requireAdmin, upload.single('poster'), announcementController.createAnnouncement);
router.put('/admin/:id', requireAdmin, upload.single('poster'), announcementController.updateAnnouncement);
router.patch('/admin/:id/status', requireAdmin, announcementController.updateStatus);
router.delete('/admin/:id', requireAdmin, announcementController.deleteAnnouncement);

router.get('/:id', announcementController.getPublicAnnouncementById);

module.exports = router;