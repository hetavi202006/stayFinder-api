const app = require('./app');
const db = require('../../db');

const port = Number(process.env.PORT || 3001);
db.initDb()
  .then(() => app.listen(port, () => console.log(`StayFinder Inventory Service listening on ${port}`)))
  .catch((error) => {
    console.error('Inventory service startup failed:', error);
    process.exit(1);
  });
