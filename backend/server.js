const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const { db } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const skillRoutes = require('./routes/skillRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const { sendSuccess, sendError } = require('./views/responseView');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
    return sendSuccess(res, 200, 'SkillBarter API & SQLite are running');
  } catch (err) {
    return sendError(res, 500, 'Database connection failed: ' + err.message);
  }
});

// MVC API Routes
app.use('/api/auth', authRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);

// Unknown API routes
app.use('/api/*', (req, res) => {
  return sendError(res, 404, 'API endpoint not found');
});

// Serve pure HTML/CSS/JS frontend directly (instant load, zero build step)
const publicDir = path.resolve(__dirname, '../public');
app.use(express.static(publicDir, { maxAge: '1h', etag: true }));

app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  return sendError(res, 500, 'Internal server error');
});

app.listen(PORT, () => {
  console.log(`SkillBarter is ready! Open http://localhost:${PORT}`);
});
