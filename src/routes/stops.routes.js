const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const stops = require('../controllers/stops.controller');

router.use(protect);
router.get('/', stops.listStops);
router.post('/', allow('admin', 'depot_clerk'), stops.createStop);
router.get('/:id', stops.getStop);
router.put('/:id', allow('admin', 'depot_clerk'), stops.updateStop);
router.delete('/:id', allow('admin'), stops.deleteStop);

module.exports = router;