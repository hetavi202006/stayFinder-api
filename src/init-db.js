const db = require('./db');

db.initDb()
  .then(async () => {
    console.log('StayFinder database schema initialized');
    await db.pool.end();
  })
  .catch(async (error) => {
    console.error('Database initialization failed:', error);
    await db.pool.end();
    process.exit(1);
  });
