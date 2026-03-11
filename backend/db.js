// ============================================
// db.js - MySQL Database Connection
// ============================================

const mysql = require('mysql2');

// Database configuration
// UPDATE THESE CREDENTIALS before running the project
const dbConfig = {
    host: 'localhost',          // MySQL host (use RDS endpoint for AWS)
    user: 'root',               // MySQL username
    password: 'password',  // MySQL password - CHANGE THIS
    database: 'bus_management', // Database name
    port: 3306,                 // MySQL port
    waitForConnections: true,
    connectionLimit: 10,        // Max pool connections
    queueLimit: 0
};

// Create a connection pool for better performance
const pool = mysql.createPool(dbConfig);

// Convert pool to use promises
const promisePool = pool.promise();

// Test the database connection on startup
pool.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
        console.error('Please check your database credentials in db.js');
        return;
    }
    console.log('✅ MySQL Database connected successfully!');
    connection.release(); // Release connection back to pool
});

module.exports = promisePool;