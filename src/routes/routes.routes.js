const router = require('express').Router();
const routes = require('../controllers/routes.controller');

router.route('/').get(routes.listRoutes).post(routes.createRoute);
router.route('/:id').get(routes.getRoute).put(routes.updateRoute).delete(routes.deleteRoute);

module.exports = router;