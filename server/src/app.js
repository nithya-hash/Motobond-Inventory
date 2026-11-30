const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── CORS: origin from env, default to Vite dev server ────────────
app.use(cors({
  origin     : process.env.CLIENT_ORIGIN || 'http://localhost:5173',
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

// ── 404 ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Central error handler (must be last) ─────────────────────────
app.use(errorHandler);

module.exports = app;
