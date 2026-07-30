require('dotenv').config();
const express = require('express');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

// Initialize app
const app = express();

// Compression middleware (should be early in the middleware chain)
app.use(compression());

// CORS
app.use(cors());

// Body parser
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Increased from 100 to 1000 to allow for SPA traffic
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});

const chatLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // Increased from 10 to 30
    message: 'Too many chat requests, please slow down.',
});

// Connect to database with optimized settings
require('./config/connect');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

//Routes
const brandRoute = require('./routes/brand');
const categoryRoute = require('./routes/category');
const adminRoute = require('./routes/admin');
const productRoute = require('./routes/product');
const slideRoute = require('./routes/slide');
const sortRoute = require('./routes/sort');
const offreRoute = require('./routes/offre');
const websiteRoute = require('./routes/website');
// const chatRoute = require('./routes/chat'); // GROQ DISABLED

app.use('/getimage', express.static('./uploads'));

// Apply rate limiting to routes
app.use('/brand', apiLimiter, brandRoute);
app.use('/category', apiLimiter, categoryRoute);
app.use('/auth', adminRoute); // No rate limit for auth
app.use('/product', apiLimiter, productRoute);
app.use('/slide', apiLimiter, slideRoute);
app.use('/sort', apiLimiter, sortRoute);
app.use('/offre', apiLimiter, offreRoute);
app.use('/website', apiLimiter, websiteRoute);
// app.use('/api/chat', chatLimiter, chatRoute); // GROQ DISABLED

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal server error'
    });
});
