const express = require('express');
const errorHandler = require('./middleware/errorHandler');
const stopsRoutes = require('./routes/stops.routes');
const routesRoutes = require('./routes/routes.routes');
const routeStopsRoutes = require('./routes/routeStops.routes');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'City Bus Pass API is running' });
});

app.use('/api/v1/stops', stopsRoutes);
app.use('/api/v1/routes', routesRoutes);
app.use('/api/v1', routeStopsRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;