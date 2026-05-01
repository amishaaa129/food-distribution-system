const pool = require('../config/database');

exports.getAllDonors = async (req, res) => {
    try {
        // Option 1: Show all donors (including inactive)
        const result = await pool.query(
            'SELECT * FROM DONOR ORDER BY Donor_ID ASC'
        );
        
        // Add rank for each donor
        for (let donor of result.rows) {
            const rankResult = await pool.query('SELECT Get_Donor_Rank($1) as rank', [donor.donor_id]);
            donor.donor_rank = rankResult.rows[0].rank;
        }
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getDonorById = async (req, res) => {
    try {
        const donorResult = await pool.query(
            'SELECT * FROM DONOR WHERE Donor_ID = $1',
            [req.params.id]
        );
        
        if (donorResult.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Donor not found' });
        }
        
        // Get donor rank
        const rankResult = await pool.query('SELECT Get_Donor_Rank($1) as rank', [req.params.id]);
        
        // Get donor donation summary
        const summaryResult = await pool.query(`
            SELECT 
                COUNT(DISTINCT f.Food_ID) as total_donations,
                COALESCE(SUM(f.Quantity), 0) as total_quantity,
                COALESCE(SUM(d.Quantity_Distributed), 0) as distributed_quantity
             FROM DONOR do
             LEFT JOIN FOOD f ON do.Donor_ID = f.Donor_ID
             LEFT JOIN DISTRIBUTION d ON f.Food_ID = d.Food_ID
             WHERE do.Donor_ID = $1`,
            [req.params.id]
        );
        
        res.json({ 
            success: true, 
            data: {
                ...donorResult.rows[0],
                donor_rank: rankResult.rows[0].rank,
                summary: summaryResult.rows[0]
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.createDonor = async (req, res) => {
    const { donor_name, donor_type, contact_no, address, email } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO DONOR (Donor_Name, Donor_Type, Contact_No, Address, Email) 
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [donor_name, donor_type, contact_no, address, email]
        );
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateDonor = async (req, res) => {
    const { donor_name, donor_type, contact_no, address, email, status } = req.body;
    try {
        const result = await pool.query(
            `UPDATE DONOR SET Donor_Name = $1, Donor_Type = $2, Contact_No = $3, 
             Address = $4, Email = $5, Status = $6, Updated_At = CURRENT_TIMESTAMP
             WHERE Donor_ID = $7 RETURNING *`,
            [donor_name, donor_type, contact_no, address, email, status, req.params.id]
        );
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.deleteDonor = async (req, res) => {
    try {
        const result = await pool.query(
            'UPDATE DONOR SET Status = $1 WHERE Donor_ID = $2 RETURNING *',
            ['Inactive', req.params.id]
        );
        res.json({ success: true, message: 'Donor deactivated' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};