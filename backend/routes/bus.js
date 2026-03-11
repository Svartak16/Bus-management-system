// ============================================
// routes/bus.js - Bus Management Routes
// ============================================

const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, verifyAdmin } = require('./auth');

// ============================================
// GET /buses - Get all buses (with optional search)
// ============================================
router.get('/', async (req, res) => {
    try {
        const { source, destination, date } = req.query;

        let query = 'SELECT * FROM buses WHERE seats_available > 0';
        let params = [];

        // Filter by source if provided
        if (source && source.trim()) {
            query += ' AND LOWER(source) LIKE LOWER(?)';
            params.push(`%${source.trim()}%`);
        }

        // Filter by destination if provided
        if (destination && destination.trim()) {
            query += ' AND LOWER(destination) LIKE LOWER(?)';
            params.push(`%${destination.trim()}%`);
        }

        query += ' ORDER BY departure_time ASC';

        const [buses] = await db.query(query, params);

        res.json({ 
            success: true, 
            count: buses.length,
            buses 
        });

    } catch (error) {
        console.error('Get buses error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error fetching buses' 
        });
    }
});

// ============================================
// GET /buses/all - Get ALL buses (admin)
// ============================================
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [buses] = await db.query('SELECT * FROM buses ORDER BY id DESC');
        res.json({ success: true, buses });
    } catch (error) {
        console.error('Get all buses error:', error);
        res.status(500).json({ success: false, message: 'Error fetching buses' });
    }
});

// ============================================
// GET /buses/:id - Get single bus by ID
// ============================================
router.get('/:id', async (req, res) => {
    try {
        const [buses] = await db.query(
            'SELECT * FROM buses WHERE id = ?', 
            [req.params.id]
        );

        if (buses.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Bus not found' 
            });
        }

        res.json({ success: true, bus: buses[0] });

    } catch (error) {
        console.error('Get bus error:', error);
        res.status(500).json({ success: false, message: 'Error fetching bus' });
    }
});

// ============================================
// POST /addBus - Add a new bus (Admin only)
// ============================================
router.post('/addBus', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { 
            bus_name, bus_number, source, destination, 
            departure_time, arrival_time, price, 
            seats_available, total_seats, bus_type 
        } = req.body;

        // Validate required fields
        if (!bus_name || !bus_number || !source || !destination || 
            !departure_time || !arrival_time || !price || !seats_available) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields are required' 
            });
        }

        // Check if bus number already exists
        const [existing] = await db.query(
            'SELECT id FROM buses WHERE bus_number = ?', 
            [bus_number]
        );

        if (existing.length > 0) {
            return res.status(409).json({ 
                success: false, 
                message: 'Bus number already exists' 
            });
        }

        // Insert new bus
        const [result] = await db.query(
            `INSERT INTO buses 
            (bus_name, bus_number, source, destination, departure_time, arrival_time, price, seats_available, total_seats, bus_type) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [bus_name, bus_number, source, destination, departure_time, arrival_time, 
             price, seats_available, total_seats || seats_available, bus_type || 'AC']
        );

        res.status(201).json({ 
            success: true, 
            message: 'Bus added successfully!',
            busId: result.insertId
        });

    } catch (error) {
        console.error('Add bus error:', error);
        res.status(500).json({ success: false, message: 'Error adding bus' });
    }
});

// ============================================
// PUT /updateBus/:id - Update bus (Admin only)
// ============================================
router.put('/updateBus/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            bus_name, bus_number, source, destination, 
            departure_time, arrival_time, price, 
            seats_available, total_seats, bus_type 
        } = req.body;

        // Check if bus exists
        const [existing] = await db.query('SELECT id FROM buses WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Bus not found' });
        }

        // Update bus record
        await db.query(
            `UPDATE buses SET 
            bus_name = ?, bus_number = ?, source = ?, destination = ?,
            departure_time = ?, arrival_time = ?, price = ?,
            seats_available = ?, total_seats = ?, bus_type = ?
            WHERE id = ?`,
            [bus_name, bus_number, source, destination, departure_time, arrival_time,
             price, seats_available, total_seats, bus_type, id]
        );

        res.json({ success: true, message: 'Bus updated successfully!' });

    } catch (error) {
        console.error('Update bus error:', error);
        res.status(500).json({ success: false, message: 'Error updating bus' });
    }
});

// ============================================
// DELETE /deleteBus/:id - Delete bus (Admin only)
// ============================================
router.delete('/deleteBus/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if bus exists
        const [existing] = await db.query('SELECT id FROM buses WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Bus not found' });
        }

        // Delete the bus
        await db.query('DELETE FROM buses WHERE id = ?', [id]);

        res.json({ success: true, message: 'Bus deleted successfully!' });

    } catch (error) {
        console.error('Delete bus error:', error);
        res.status(500).json({ success: false, message: 'Error deleting bus' });
    }
});

module.exports = router;