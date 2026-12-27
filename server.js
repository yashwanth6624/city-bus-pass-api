require('dotenv').config();
const { connectMongo } = require('./src/config/mongo');
const models = require('./src/models');
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

connectMongo()
  .then(() => Promise.all(Object.values(models).map((model) => model.init()))) // builds the unique indexes
  .then(() => app.listen(PORT, () => console.log('Server running on port ' + PORT)))
  .catch((err) => {
    console.error('Startup failed: ' + err.message);
    process.exit(1);
  });