const fs = require('fs');
const path = require('path');

const logDir = path.join(process.cwd(), 'logs');
fs.mkdirSync(logDir, { recursive: true });

const accessStream = fs.createWriteStream(path.join(logDir, 'access.log'), { flags: 'a' });
const errorStream = fs.createWriteStream(path.join(logDir, 'error.log'), { flags: 'a' });
accessStream.on('error', () => {});
errorStream.on('error', () => {});

const logAccess = (line) => accessStream.write(line + '\n');
const logError = (line) => errorStream.write(line + '\n');

module.exports = { logAccess, logError };