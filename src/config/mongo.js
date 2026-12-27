const mongoose = require('mongoose');

// Connects once; fails fast (8 seconds) when the URI, user or IP access is wrong
const connectMongo = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing in .env');
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  return mongoose.connection;
};

module.exports = { connectMongo };