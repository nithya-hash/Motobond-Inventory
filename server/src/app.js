const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const app = express();

// ── Security & Utility Middleware ─────────────────────────────────
app.use(helmet());                       // secure HTTP headers
app.use(cors());                         // allow cross-origin requests
app.use(morgan('dev'));                  // request logging
app.use(express.json());                 // parse JSON request bodies
app.use(express.urlencoded({ extended: true }));

// ── Health Check ──────────────────────────────────────────────────
/**
 * GET /api/health
 * Returns a simple status payload so load-balancers / ops teams can
 * confirm the server is alive and connected to MongoDB.
 */
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  const dbStatus =
    mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  res.status(200).json({
    status : 'ok',
    message: 'Motobond Industries – Inventory API is running',
    db     : dbStatus,
    uptime : `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
  });
});

// ── 404 Catch-All ─────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

// ── Global Error Handler ──────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    status : 'error',
    message: err.message || 'Internal server error',
  });
});

module.exports = app;
