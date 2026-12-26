const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const PASS_DIR = path.join(process.cwd(), 'passes');

const newPassNumber = () =>
  'BP-' + new Date().getFullYear() + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();

const passFilePath = (passNumber) => path.join(PASS_DIR, passNumber + '.txt');

// File task (Module 6): fs promises API with async/await, no sync calls
const writePassFile = async (pass, holder, route, reviewer) => {
  await fs.mkdir(PASS_DIR, { recursive: true });
  const text = [
    'CITY BUS PASS',
    '-------------',
    'Pass number : ' + pass.pass_number,
    'Holder      : ' + holder.name + ' (' + holder.email + ')',
    'Route       : ' + route.route_number + ' - ' + route.name,
    'Depot       : ' + route.depot,
    'Bus type    : ' + route.bus_type,
    'Valid from  : ' + pass.valid_from,
    'Valid until : ' + pass.valid_until,
    'Issued by   : ' + reviewer.name,
    'Issued on   : ' + new Date().toISOString()
  ].join('\n') + '\n';
  await fs.writeFile(passFilePath(pass.pass_number), text, 'utf8');
};

const readPassFile = (passNumber) => fs.readFile(passFilePath(passNumber), 'utf8');
const removePassFile = (passNumber) => fs.rm(passFilePath(passNumber), { force: true });

module.exports = { newPassNumber, writePassFile, readPassFile, removePassFile };