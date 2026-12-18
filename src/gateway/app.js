const path = require('path');
const express = require('express');
const httpProxy = require('http-proxy');

const app = express();
const proxy = httpProxy.createProxyServer({ changeOrigin: true });
const inventoryTarget = process.env.INVENTORY_SERVICE_URL || 'http://localhost:3001';
const bookingTarget = process.env.BOOKING_SERVICE_URL || 'http://localhost:3002';

proxy.on('error', (error, req, res) => {
  console.error('Upstream service proxy error:', error.message);
  if (!res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
  }
  res.end(JSON.stringify({ error: 'Upstream service unavailable' }));
});

app.use(express.static(path.join(__dirname, '..', '..', 'public')));
app.get('/health', (req, res) => res.json({ service: 'api-gateway', status: 'ok' }));

app.use('/api/hotels', (req, res) => {
  req.url = req.originalUrl;
  proxy.web(req, res, { target: inventoryTarget });
});
app.use('/api/bookings', (req, res) => {
  req.url = req.originalUrl;
  proxy.web(req, res, { target: bookingTarget });
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
module.exports = app;
