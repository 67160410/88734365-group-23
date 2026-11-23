const express = require('express');
const db = require('./db');
const authRoutes = require('./routes/auth');
const ticketRoutes = require('./routes/tickets');
const adminRoutes = require('./routes/admin');
const { errorHandler } = require('./errorHandler');

function createApp({ clock = () => new Date() } = {}) {
  const app = express();
  app.locals.clock = clock;
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'not_found' } });
  });
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
