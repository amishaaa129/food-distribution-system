const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all users
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT user_id, username, email, full_name, role, phone, donor_id, ngo_id, is_active, last_login, created_at FROM users ORDER BY user_id DESC'
        );
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get user by ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM users WHERE user_id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create user
router.post('/', async (req, res) => {
    const { username, password_hash, email, full_name, role, phone, donor_id, ngo_id } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO users (username, password_hash, email, full_name, role, phone, donor_id, ngo_id) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [username, password_hash, email, full_name, role, phone, donor_id || null, ngo_id || null]
        );
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update user
router.put('/:id', async (req, res) => {
    const { email, full_name, role, phone, is_active } = req.body;
    try {
        const result = await pool.query(
            `UPDATE users SET email = $1, full_name = $2, role = $3, phone = $4, is_active = $5, updated_at = CURRENT_TIMESTAMP 
             WHERE user_id = $6 RETURNING *`,
            [email, full_name, role, phone, is_active, req.params.id]
        );
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete user
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE user_id = $1', [req.params.id]);
        res.json({ success: true, message: 'User deleted' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;