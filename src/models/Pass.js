const mongoose = require('mongoose');
const toJSON = require('./toJson');

const passSchema = new mongoose.Schema(
  {
    pass_number: { type: String, required: true, unique: true },
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'PassApplication', required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    valid_from: { type: Date, required: true },
    valid_until: { type: Date, required: true },
    status: { type: String, enum: ['active', 'expired'], default: 'active' }
  },
  { toJSON }
);

module.exports = mongoose.model('Pass', passSchema);