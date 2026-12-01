const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust the first reverse proxy in production so req.ip reflects the client IP.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ── CORS: comma-separated origins from env, default to Vite dev server ──
const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const allowedOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin     : allowedOrigins.length > 0 ? allowedOrigins : ['http://localhost:5173'],
  credentials: true,
}));

app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health check ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    success  : true,
    message  : 'Motobond Industries – Inventory API is running',
    db       : mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime   : `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ────────────────────────────────────────────────────
app.use('/api/products',     require('./routes/productRoutes'));
app.use('/api/vendors',      require('./routes/vendorRoutes'));
app.use('/api/purchases',    require('./routes/purchaseRoutes'));
app.use('/api/stock',        require('./routes/stockRoutes'));
app.use('/api/rolls',        require('./routes/rollRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/dashboard',    require('./routes/dashboardRoutes'));
app.use('/api/enquiries',    require('./routes/enquiryRoutes'));

// ── 404 ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Central error handler (must be last) ─────────────────────────
app.use(errorHandler);

module.exports = app;
