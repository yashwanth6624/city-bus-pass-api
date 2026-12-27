const mongoose = require('mongoose');
const toJSON = require('./toJson');

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], unique: true, trim: true, minlength: 2, maxlength: 100 },
    area: { type: String, trim: true, maxlength: 100 }
  },
  { toJSON }
);

module.exports = mongoose.model('Stop', stopSchema);