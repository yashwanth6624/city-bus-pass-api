const mongoose = require('mongoose');
const toJSON = require('./toJson');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email must be a valid email address']
    },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'depot_clerk', 'commuter'], default: 'commuter' }
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, toJSON }
);

module.exports = mongoose.model('User', userSchema);