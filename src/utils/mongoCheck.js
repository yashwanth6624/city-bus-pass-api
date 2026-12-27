require('dotenv').config();
const mongoose = require('mongoose');
const { connectMongo } = require('../config/mongo');
const models = require('../models');

(async () => {
  try {
    await connectMongo();
    // creates the collections and their unique indexes
    await Promise.all(Object.values(models).map((model) => model.init()));
    console.log('Connected to MongoDB database: ' + mongoose.connection.name);
    for (const [name, model] of Object.entries(models)) {
      console.log(name + ': ' + (await model.countDocuments()) + ' documents');
    }
  } catch (err) {
    console.error('MongoDB check failed: ' + err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();