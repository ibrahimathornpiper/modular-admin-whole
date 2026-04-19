require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { ensureKeys } = require('./config/keys');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 4000;

// ==========================================
// PRODUCTION SECURITY HARDENING
// ==========================================

// 1. Trust Proxy (needed for Nginx/Load Balancers to get real client IP)
app.set('trust proxy', 1);

// 2. Helmet for HTTP Security Headers
app.use(helmet());

// 3. CORS Configuration
app.use(cors({
  origin: '*', // Allow all client-proxy instances
  methods: ['GET', 'POST', 'OPTIONS'], // Strict method limit
  allowedHeaders: ['Content-Type', 'Authorization'], // Strict header limit
  credentials: true,
}));

// 4. Global API Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 150, // Limit each IP to 150 requests per windowMs
  message: { error: 'Too many requests from this IP, please try again after a minute' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Generate RSA keys if missing
ensureKeys();

// Parsing & Logging
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Apply Rate Limit globally to all API routes
app.use('/api/', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/clients', require('./routes/clients'));
app.use('/api/v1/modules', require('./routes/modules'));
app.use('/api/v1', require('./routes/licenses'));
app.use('/api/proxy', require('./routes/proxy'));

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

// Listen on all network interfaces (0.0.0.0)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 License Server running in production mode`);
  console.log(`📡 Interface: 0.0.0.0:${PORT}`);
  console.log(`🌍 Public IP: 16.171.30.62`);
});
