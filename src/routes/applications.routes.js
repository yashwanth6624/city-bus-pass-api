const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const apps = require('../controllers/applications.controller');

router.use(protect);
router.get('/', apps.listApplications);
router.post('/', allow('commuter'), apps.createApplication);
router.get('/:id', apps.getApplication);
router.put('/:id', allow('commuter'), apps.updateApplication);
router.patch('/:id/review', allow('admin', 'depot_clerk'), apps.reviewApplication);
router.delete('/:id', allow('commuter', 'admin'), apps.deleteApplication);

module.exports = router;