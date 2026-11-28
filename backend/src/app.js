require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const xss = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');

const connectDB = require('./config/db');

const app = express();

// Body parsing
app.use(express.json({ limit: '10kb' }));

// Security
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));

// Dev-only time travel routes (missed-day testing)
if (process.env.NODE_ENV !== 'production') {
  app.use('/api/dev', require('./routes/dev'))
}
app.use(xss());
app.use(mongoSanitize());

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

// Dev logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is healthy' });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/daily-streak', require('./routes/dailyStreak'));
app.use('/api/wallet', require('./routes/wallet'));

// 404
app.use('*', (req, res) => {
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Not found' });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error('⚠️ Error handler:', err.message, err.stack);
  const status = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ success: false, code: err.code || 'SERVER_ERROR', message });
});

module.exports = app;
// Dev-only time travel routes (missed-day testing)  
if (process.env.NODE_ENV !== 'production') {  
  app.use('/api/dev', require('./routes/dev'))  
} 
