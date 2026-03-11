// ============================================
// server.js - Main Express Server
// ============================================

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

// Import route files
const { router: authRouter } = require('./routes/auth');
const busRouter = require('./routes/bus');
const bookingRouter = require('./routes/booking');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// Middleware Configuration
// ============================================

// Enable CORS for all origins (restrict in production)
app.use(cors({
    origin: '*', // In production, set to your frontend URL
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parse JSON request bodies
app.use(bodyParser.json());

// Parse URL-encoded bodies
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// ============================================
// API Routes
// ============================================

// Auth routes: /register, /login
app.use('/', authRouter);

// Bus routes: /buses, /addBus, /updateBus, /deleteBus
app.use('/buses', busRouter);

// Booking routes: /book, /mybookings
app.use('/', bookingRouter);

// ============================================
// Default Route - Serve Frontend
// ============================================
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ============================================
// 404 Handler
// ============================================
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// ============================================
// Global Error Handler
// ============================================
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

// ============================================
// Start Server
// ============================================
app.listen(PORT, () => {
    console.log('================================================');
    console.log('  🚌 Bus Management System - Server Started');
    console.log('================================================');
    console.log(`  Server running at: http://localhost:${PORT}`);
    console.log(`  API Base URL:      http://localhost:${PORT}/`);
    console.log('================================================');
});

module.exports = app;