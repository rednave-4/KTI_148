const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const { requireAdmin } = require('../middleware/auth');

// PUBLIC
router.get('/', locationController.getLocations);
router.get('/search', locationController.searchLocations);
router.get('/public-map-mapping', locationController.getPublicMapMapping);
router.get('/by-svg/:svgId', locationController.getLocationBySvgId);
router.get('/:id', locationController.getLocationById);
router.get('/:id/navigation', locationController.getNavigationData);

// ADMIN
router.get('/admin/list', requireAdmin, locationController.getAdminLocations);
router.post('/admin', requireAdmin, locationController.createLocation);
router.put('/admin/:id', requireAdmin, locationController.updateLocation);
router.delete('/admin/:id', requireAdmin, locationController.deleteLocation);

module.exports = router;