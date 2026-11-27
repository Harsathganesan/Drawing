const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const orderRoutes = require('./routes/orderRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const galleryRoutes = require('./routes/galleryRoutes');
const priceRoutes = require('./routes/priceRoutes');

// Load env vars
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// Middleware
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  /\.vercel\.app$/ // Allows all Vercel subdomains
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const isAllowed = allowedOrigins.some(o => 
      typeof o === 'string' ? o === origin : o.test(origin)
    );

    if (isAllowed || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    
    return callback(new Error('CORS Policy Error'), false);
  },
  credentials: true
}));

app.options('*', cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection middleware
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('DB Connection Failed:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Database Connection Error. Please verify MONGODB_URI.'
    });
  }
});

// Serve static files (skip mkdir on read-only Vercel serverless filesystem)
if (!process.env.VERCEL) {
  const uploadDir = path.join(__dirname, 'uploads');
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    app.use('/uploads', express.static(uploadDir));
  } catch (_) {}
}

// Routes
app.use('/api/orders', orderRoutes);
app.use('/orders', orderRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/feedbacks', feedbackRoutes); // Added plural for admin compatibility
app.use('/feedback', feedbackRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/gallery', galleryRoutes);
app.use('/api/prices', priceRoutes);
app.use('/prices', priceRoutes);

// Health checks
app.get('/api/ping', (req, res) => res.json({ status: 'API is alive', time: new Date() }));
app.get('/', (req, res) => res.send('Drawing App Backend is running...'));

// Error handling middleware
app.use((err, req, res, next) => {
  const errorLog = `[${new Date().toISOString()}] ${req.method} ${req.url}\n${err.stack}\n\n`;
  try {
    fs.appendFileSync(path.join(__dirname, 'error.log'), errorLog);
  } catch (_) {}
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal Server Error', error: err.message });
});

const PORT = process.env.PORT || 5001;
if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    
    // Keep-alive mechanism to prevent Render from sleeping
    const RENDER_URL = process.env.RENDER_URL || 'https://drawing-8587.onrender.com/api/ping';
    setInterval(() => {
      const https = require('https');
      https.get(RENDER_URL, (res) => {
        console.log(`Keep-alive ping sent to ${RENDER_URL}. Status: ${res.statusCode}`);
      }).on('error', (err) => {
        console.error(`Keep-alive ping failed: ${err.message}`);
      });
    }, 5 * 60 * 1000); // 5 minutes
  });
}

module.exports = app;
