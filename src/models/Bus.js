const mongoose = require('mongoose');
const toJSON = require('./toJson');

const busSchema = new mongoose.Schema(
  {
    registration_no: {
      type: String,
      required: [true, 'registration_no is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 20
    },
    bus_type: { type: String, required: [true, 'bus_type is required'], enum: ['ordinary', 'express', 'ac'] },
    capacity: {
      type: Number,
      required: [true, 'capacity is required'],
      min: [1, 'capacity must be at least 1'],
      max: [200, 'capacity must be at most 200'],
      validate: { validator: Number.isInteger, message: 'capacity must be a whole number' }
    },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', default: null }
  },
  { toJSON }
);

module.exports = mongoose.model('Bus', busSchema);