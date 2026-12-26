const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const passes = require('../controllers/passes.controller');

router.use(protect);
router.get('/', passes.listPasses);
router.get('/:id', passes.getPass);
router.get('/:id/file', passes.getPassFile);
router.patch('/:id/status', allow('admin'), passes.updatePassStatus);
router.delete('/:id', allow('admin'), passes.deletePass);

module.exports = router;