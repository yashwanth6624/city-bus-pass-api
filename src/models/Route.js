const mongoose = require('mongoose');
const toJSON = require('./toJson');

const routeSchema = new mongoose.Schema(
  {
    route_number: { type: String, required: [true, 'route_number is required'], unique: true, trim: true, maxlength: 20 },
    name: { type: String, required: [true, 'name is required'], trim: true, minlength: 2, maxlength: 100 },
    depot: { type: String, required: [true, 'depot is required'], trim: true, minlength: 2, maxlength: 100 },
    bus_type: { type: String, required: [true, 'bus_type is required'], enum: ['ordinary', 'express', 'ac'] },
    length_km: { type: Number, required: [true, 'length_km is required'], min: [0.1, 'length_km must be at least 0.1'] },
    first_departure: {
      type: String,
      required: [true, 'first_departure is required'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'first_departure must be HH:MM (24 hour)']
    }
  },
  { toJSON }
);

// Speeds up the search, filter and sort used by GET /routes
routeSchema.index({ depot: 1, bus_type: 1 });

module.exports = mongoose.model('Route', routeSchema);