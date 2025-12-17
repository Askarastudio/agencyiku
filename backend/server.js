const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const { 
  globalErrorHandler, 
  notFoundHandler, 
  requestLogger 
} = require('./middleware/errorHandler');
require('dotenv').config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));
app.use(requestLogger);

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'TikTok Agency Management API' });
});

// Mount routers
app.use('/api/auth', require('./routes/auth'));
app.use('/api/talents', require('./routes/talents'));
app.use('/api/contracts', require('./routes/contractRoutes'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/schedules', require('./routes/schedule'));
app.use('/api/payroll', require('./routes/payroll'));
app.use('/api/shu', require('./routes/shu'));
app.use('/api/revenue', require('./routes/revenue'));
app.use('/api/products', require('./routes/product'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/reports', require('./routes/reports'));

// 404 handler for undefined routes
app.use(notFoundHandler);

// Global error handling middleware
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;