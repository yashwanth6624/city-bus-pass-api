require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../config/db');

const [name, email, password, role] = process.argv.slice(2);
const ROLES = ['admin', 'depot_clerk', 'commuter'];

if (!name || !email || !password || !ROLES.includes(role)) {
  console.log('Usage: node src/utils/seedUser.js "<name>" <email> <password> <admin|depot_clerk|commuter>');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
  name,
  email.toLowerCase(),
  hash,
  role
);
console.log('Created ' + role + ': ' + email);