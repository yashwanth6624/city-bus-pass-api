const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const buses = require('../controllers/buses.controller');

router.use(protect);
router.get('/', buses.listBuses);
router.post('/', allow('admin', 'depot_clerk'), buses.createBus);
router.get('/:id', buses.getBus);
router.put('/:id', allow('admin', 'depot_clerk'), buses.updateBus);
router.delete('/:id', allow('admin'), buses.deleteBus);

module.exports = router;