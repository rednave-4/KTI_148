const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', locationController.getLocations);
router.get('/search', locationController.searchLocations);
router.get('/public-map-mapping', locationController.getPublicMapMapping);
router.get('/by-svg/:svgId', locationController.getLocationBySvgId);
router.get('/:id', locationController.getLocationById);
router.get('/:id/navigation', locationController.getNavigationData);

router.get('/admin/list', requireAdmin, locationController.getAdminLocations);
router.get('/admin/map-elements', requireAdmin, locationController.getAdminMapElements);
router.post('/admin/map-elements', requireAdmin, locationController.upsertMapElement);
router.delete('/admin/map-elements/:id', requireAdmin, locationController.deleteMapElement);
router.post('/admin/bulk', requireAdmin, locationController.bulkLocationAction);
router.post('/admin', requireAdmin, upload.single('photo'), locationController.createLocation);
router.put('/admin/:id', requireAdmin, upload.single('photo'), locationController.updateLocation);
router.delete('/admin/:id', requireAdmin, locationController.deleteLocation);

module.exports = router;