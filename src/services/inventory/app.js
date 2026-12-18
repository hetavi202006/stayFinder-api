const express = require('express');
const hotels = require('../../routes/hotels');

const app = express();
app.use(express.json());
app.get('/health', (req, res) => res.json({ service: 'inventory', status: 'ok' }));
app.use('/api/hotels', hotels);
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error('Inventory service error:', err);
  res.status(500).json({ error: 'Internal server error' });
});
module.exports = app;
