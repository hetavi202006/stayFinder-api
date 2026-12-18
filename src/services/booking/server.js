const app = require('./app');
const db = require('../../db');

const port = Number(process.env.PORT || 3002);
db.initDb()
  .then(() => app.listen(port, () => console.log(`StayFinder Booking Service listening on ${port}`)))
  .catch((error) => {
    console.error('Booking service startup failed:', error);
    process.exit(1);
  });
