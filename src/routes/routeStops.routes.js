const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const rs = require('../controllers/routeStops.controller');

router.get('/routes/:routeId/stops', protect, rs.listRouteStops);
router.post('/routes/:routeId/stops', protect, allow('admin', 'depot_clerk'), rs.addRouteStop);
router.delete('/routes/:routeId/stops/:stopId', protect, allow('admin', 'depot_clerk'), rs.removeRouteStop);
router.get('/stops/:stopId/routes', protect, rs.listRoutesForStop);

module.exports = router;