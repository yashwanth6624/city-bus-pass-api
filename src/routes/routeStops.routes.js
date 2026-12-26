const router = require('express').Router();
const rs = require('../controllers/routeStops.controller');

router.route('/routes/:routeId/stops').get(rs.listRouteStops).post(rs.addRouteStop);
router.delete('/routes/:routeId/stops/:stopId', rs.removeRouteStop);
router.get('/stops/:stopId/routes', rs.listRoutesForStop);

module.exports = router;