const mongoose = require('mongoose');
const toJSON = require('./toJson');

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    type: { type: String, enum: ['new', 'renewal'], default: 'new' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewed_at: { type: Date, default: null }
  },
  { timestamps: { createdAt: 'applied_at', updatedAt: 'updated_at' }, toJSON }
);

module.exports = mongoose.model('PassApplication', applicationSchema);