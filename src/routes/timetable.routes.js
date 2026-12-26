const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const timetable = require('../controllers/timetable.controller');

router.post('/import', protect, allow('admin', 'depot_clerk'), timetable.importTimetable);

module.exports = router;