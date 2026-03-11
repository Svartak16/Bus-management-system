// ============================================
// routes/booking.js - Booking Management Routes
// ============================================

const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, verifyAdmin } = require('./auth');

// ============================================
// POST /book - Book a ticket
// ============================================
router.post('/book', verifyToken, async (req, res) => {
    const connection = await db.getConnection();
    try {
        const { 
            bus_id, passenger_name, passenger_age, 
            passenger_gender, travel_date 
        } = req.body;
        const user_id = req.user.userId;

        // Validate required fields
        if (!bus_id || !passenger_name || !passenger_age || !passenger_gender || !travel_date) {
            connection.release();
            return res.status(400).json({ 
                success: false, 
                message: 'All passenger details are required' 
            });
        }

        // Start transaction to prevent race conditions on seat booking
        await connection.beginTransaction();

        // Lock the bus row and check seat availability
        const [buses] = await connection.query(
            'SELECT * FROM buses WHERE id = ? FOR UPDATE', 
            [bus_id]
        );

        if (buses.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(404).json({ success: false, message: 'Bus not found' });
        }

        const bus = buses[0];

        if (bus.seats_available <= 0) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ 
                success: false, 
                message: 'No seats available on this bus' 
            });
        }

        // Generate seat number (e.g., A1, A2, B1...)
        const seatsTaken = bus.total_seats - bus.seats_available;
        const row = String.fromCharCode(65 + Math.floor(seatsTaken / 4)); // A, B, C...
        const col = (seatsTaken % 4) + 1;
        const seat_number = `${row}${col}`;

        // Calculate total amount
        const total_amount = bus.price;
        const booking_date = new Date().toISOString().split('T')[0];

        // Insert booking
        const [bookingResult] = await connection.query(
            `INSERT INTO bookings 
            (user_id, bus_id, passenger_name, passenger_age, passenger_gender, seat_number, booking_date, travel_date, total_amount) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [user_id, bus_id, passenger_name, passenger_age, passenger_gender, 
             seat_number, booking_date, travel_date, total_amount]
        );

        // Decrease available seats
        await connection.query(
            'UPDATE buses SET seats_available = seats_available - 1 WHERE id = ?',
            [bus_id]
        );

        // Commit transaction
        await connection.commit();
        connection.release();

        res.status(201).json({ 
            success: true, 
            message: 'Booking confirmed successfully!',
            booking: {
                id: bookingResult.insertId,
                seat_number,
                bus_name: bus.bus_name,
                source: bus.source,
                destination: bus.destination,
                departure_time: bus.departure_time,
                travel_date,
                total_amount,
                passenger_name
            }
        });

    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error('Booking error:', error);
        res.status(500).json({ success: false, message: 'Error processing booking' });
    }
});

// ============================================
// GET /mybookings - Get user's bookings
// ============================================
router.get('/mybookings', verifyToken, async (req, res) => {
    try {
        const user_id = req.user.userId;

        const [bookings] = await db.query(
            `SELECT 
                b.id, b.passenger_name, b.passenger_age, b.passenger_gender,
                b.seat_number, b.booking_date, b.travel_date, b.total_amount, b.status,
                bus.bus_name, bus.bus_number, bus.source, bus.destination, 
                bus.departure_time, bus.arrival_time, bus.bus_type
            FROM bookings b
            JOIN buses bus ON b.bus_id = bus.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC`,
            [user_id]
        );

        res.json({ 
            success: true, 
            count: bookings.length,
            bookings 
        });

    } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({ success: false, message: 'Error fetching bookings' });
    }
});

// ============================================
// GET /allbookings - Get all bookings (Admin only)
// ============================================
router.get('/allbookings', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [bookings] = await db.query(
            `SELECT 
                b.id, b.passenger_name, b.passenger_age, b.passenger_gender,
                b.seat_number, b.booking_date, b.travel_date, b.total_amount, b.status,
                b.created_at,
                u.name as user_name, u.email as user_email,
                bus.bus_name, bus.bus_number, bus.source, bus.destination,
                bus.departure_time, bus.bus_type
            FROM bookings b
            JOIN users u ON b.user_id = u.id
            JOIN buses bus ON b.bus_id = bus.id
            ORDER BY b.created_at DESC`
        );

        res.json({ 
            success: true, 
            count: bookings.length,
            bookings 
        });

    } catch (error) {
        console.error('Get all bookings error:', error);
        res.status(500).json({ success: false, message: 'Error fetching bookings' });
    }
});

// ============================================
// PUT /cancel/:id - Cancel a booking
// ============================================
router.put('/cancel/:id', verifyToken, async (req, res) => {
    const connection = await db.getConnection();
    try {
        const { id } = req.params;
        const user_id = req.user.userId;

        await connection.beginTransaction();

        // Find the booking
        const [bookings] = await connection.query(
            'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
            [id, user_id]
        );

        if (bookings.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }

        if (bookings[0].status === 'cancelled') {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ success: false, message: 'Booking already cancelled' });
        }

        // Update booking status
        await connection.query(
            'UPDATE bookings SET status = ? WHERE id = ?',
            ['cancelled', id]
        );

        // Restore the seat
        await connection.query(
            'UPDATE buses SET seats_available = seats_available + 1 WHERE id = ?',
            [bookings[0].bus_id]
        );

        await connection.commit();
        connection.release();

        res.json({ success: true, message: 'Booking cancelled successfully!' });

    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error('Cancel booking error:', error);
        res.status(500).json({ success: false, message: 'Error cancelling booking' });
    }
});

module.exports = router;