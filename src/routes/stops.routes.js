const router = require('express').Router();
const stops = require('../controllers/stops.controller');

router.route('/').get(stops.listStops).post(stops.createStop);
router.route('/:id').get(stops.getStop).put(stops.updateStop).delete(stops.deleteStop);

module.exports = router;