const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get NGO Distribution Report
router.get('/ngo-distribution', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM NGO_Distribution_Report');
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Donor Contribution Report
router.get('/donor-contribution', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM Donor_Contribution_Report');
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Area Distribution Summary
router.get('/area-summary', async (req, res) => {
    const { area } = req.query;
    try {
        const result = await pool.query('SELECT * FROM Get_Area_Distribution_Summary($1)', [area || null]);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Total Food Distributed
router.get('/total-distributed', async (req, res) => {
    try {
        const result = await pool.query('SELECT Total_Food_Distributed() as total');
        res.json({ success: true, total: result.rows[0].total });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Donor Rank
router.get('/donor-rank/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT Get_Donor_Rank($1) as rank', [req.params.id]);
        res.json({ success: true, rank: result.rows[0].rank });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;