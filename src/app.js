const express = require('express');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth.routes');
const stopsRoutes = require('./routes/stops.routes');
const routesRoutes = require('./routes/routes.routes');
const busesRoutes = require('./routes/buses.routes');
const routeStopsRoutes = require('./routes/routeStops.routes');
const applicationsRoutes = require('./routes/applications.routes');
const passesRoutes = require('./routes/passes.routes');
const timetableRoutes = require('./routes/timetable.routes');

const app = express();

app.use(requestLogger);
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'City Bus Pass API is running' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/stops', stopsRoutes);
app.use('/api/v1/routes', routesRoutes);
app.use('/api/v1/buses', busesRoutes);
app.use('/api/v1/applications', applicationsRoutes);
app.use('/api/v1/passes', passesRoutes);
app.use('/api/v1/timetable', timetableRoutes);
app.use('/api/v1', routeStopsRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;