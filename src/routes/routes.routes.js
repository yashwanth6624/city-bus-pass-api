const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const routes = require('../controllers/routes.controller');

router.use(protect);
router.get('/', routes.listRoutes);
router.post('/', allow('admin', 'depot_clerk'), routes.createRoute);
router.get('/:id', routes.getRoute);
router.put('/:id', allow('admin', 'depot_clerk'), routes.updateRoute);
router.delete('/:id', allow('admin'), routes.deleteRoute);

module.exports = router;