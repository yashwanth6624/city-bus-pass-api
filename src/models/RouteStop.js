const mongoose = require('mongoose');
const toJSON = require('./toJson');

// Reference design: a stop can belong to many routes and a route has many stops,
// so the link lives in its own collection and points to both with ObjectIds.
const routeStopSchema = new mongoose.Schema(
  {
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    stop: { type: mongoose.Schema.Types.ObjectId, ref: 'Stop', required: true },
    stop_order: {
      type: Number,
      required: [true, 'stop_order is required'],
      min: [1, 'stop_order must be at least 1'],
      validate: { validator: Number.isInteger, message: 'stop_order must be a whole number' }
    },
    arrival_time: { type: String, match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'arrival_time must be HH:MM (24 hour)'] }
  },
  { toJSON }
);

routeStopSchema.index({ route: 1, stop_order: 1 }, { unique: true });
routeStopSchema.index({ route: 1, stop: 1 }, { unique: true });

module.exports = mongoose.model('RouteStop', routeStopSchema);