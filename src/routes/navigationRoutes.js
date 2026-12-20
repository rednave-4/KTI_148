const express = require('express');
const router = express.Router();
const navigationController = require('../controllers/navigationController');
const { requireAdmin } = require('../middleware/auth'); 

router.get('/route', navigationController.getRoute);

router.get('/admin/graph', requireAdmin, navigationController.getMapGraph);
router.post('/admin/nodes', requireAdmin, navigationController.createNode);
router.delete('/admin/nodes/:id', requireAdmin, navigationController.deleteNode);
router.post('/admin/edges', requireAdmin, navigationController.createEdge);
router.delete('/admin/edges/:id', requireAdmin, navigationController.deleteEdge);
router.post('/admin/link-location', requireAdmin, navigationController.linkLocationNode);
router.delete('/admin/link-location/:location_id/:node_id', requireAdmin, navigationController.unlinkLocationNode);

module.exports = router;