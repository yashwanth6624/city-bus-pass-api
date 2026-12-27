require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { connectMongo } = require('../config/mongo');
const { User } = require('../models');

const [name, email, password, role] = process.argv.slice(2);
const ROLES = ['admin', 'depot_clerk', 'commuter'];

if (!name || !email || !password || !ROLES.includes(role)) {
  console.log('Usage: node src/utils/seedUser.js "<name>" <email> <password> <admin|depot_clerk|commuter>');
  process.exit(1);
}

(async () => {
  try {
    await connectMongo();
    await User.init();
    await User.create({ name, email: email.toLowerCase(), password_hash: bcrypt.hashSync(password, 10), role });
    console.log('Created ' + role + ': ' + email);
  } catch (err) {
    console.error(err.code === 11000 ? 'That email already exists' : 'Seed failed: ' + err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();