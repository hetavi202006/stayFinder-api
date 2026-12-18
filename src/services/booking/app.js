const express = require('express');
const bookings = require('../../routes/bookings');

const app = express();
app.use(express.json());
app.get('/health', (req, res) => res.json({ service: 'booking', status: 'ok' }));
app.use('/api/bookings', bookings);
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error('Booking service error:', err);
  res.status(500).json({ error: 'Internal server error' });
});
module.exports = app;
