const pool = require('../config/database');

// Get all NGOs
exports.getAllNGOs = async (req, res) => {
    try {
        // Show all NGOs (including inactive)
        const result = await pool.query(
            'SELECT * FROM NGO ORDER BY NGO_ID ASC'
        );
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting NGOs:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get NGO by ID with distribution summary
exports.getNGOById = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Get NGO details
        const ngoResult = await pool.query(
            'SELECT * FROM NGO WHERE NGO_ID = $1',
            [id]
        );
        
        if (ngoResult.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'NGO not found' });
        }
        
        // Get distribution summary for this NGO
        const summaryResult = await pool.query(
            `SELECT 
                COUNT(DISTINCT d.Distribution_ID) as total_distributions,
                COALESCE(SUM(d.Quantity_Distributed), 0) as total_food_distributed,
                COUNT(DISTINCT d.Beneficiary_ID) as beneficiaries_served,
                COUNT(DISTINCT d.Donor_ID) as donors_partnered
             FROM DISTRIBUTION d
             WHERE d.NGO_ID = $1 AND d.Distribution_Status = 'Completed'`,
            [id]
        );
        
        // Get recent distributions by this NGO
        const recentResult = await pool.query(
            `SELECT d.*, 
                    don.Donor_Name, 
                    f.Food_Type, 
                    b.Name as Beneficiary_Name
             FROM DISTRIBUTION d
             JOIN DONOR don ON d.Donor_ID = don.Donor_ID
             JOIN FOOD f ON d.Food_ID = f.Food_ID
             JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
             WHERE d.NGO_ID = $1
             ORDER BY d.Distribution_Date DESC
             LIMIT 10`,
            [id]
        );
        
        res.json({ 
            success: true, 
            data: {
                ...ngoResult.rows[0],
                summary: summaryResult.rows[0],
                recent_distributions: recentResult.rows
            }
        });
    } catch (error) {
        console.error('Error getting NGO by ID:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Create new NGO
exports.createNGO = async (req, res) => {
    try {
        const { ngo_name, location, contact_no, email, registration_number } = req.body;
        
        // Validate required fields
        if (!ngo_name || !location || !contact_no) {
            return res.status(400).json({ 
                success: false, 
                error: 'NGO Name, Location, and Contact Number are required' 
            });
        }
        
        const result = await pool.query(
            `INSERT INTO NGO (NGO_Name, Location, Contact_No, Email, Registration_Number) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [ngo_name, location, contact_no, email || null, registration_number || null]
        );
        
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error creating NGO:', error);
        
        // Handle duplicate contact number
        if (error.code === '23505') {
            if (error.constraint === 'ngo_contact_no_key') {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Contact number already exists' 
                });
            }
            if (error.constraint === 'ngo_registration_number_key') {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Registration number already exists' 
                });
            }
        }
        
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update NGO
exports.updateNGO = async (req, res) => {
    try {
        const { id } = req.params;
        const { ngo_name, location, contact_no, email, registration_number, status } = req.body;
        
        const result = await pool.query(
            `UPDATE NGO 
             SET NGO_Name = COALESCE($1, NGO_Name),
                 Location = COALESCE($2, Location),
                 Contact_No = COALESCE($3, Contact_No),
                 Email = COALESCE($4, Email),
                 Registration_Number = COALESCE($5, Registration_Number),
                 Status = COALESCE($6, Status)
             WHERE NGO_ID = $7 
             RETURNING *`,
            [ngo_name, location, contact_no, email, registration_number, status, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'NGO not found' });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error updating NGO:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Delete NGO (soft delete - set status to Inactive)
exports.deleteNGO = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if NGO has any distributions
        const checkResult = await pool.query(
            'SELECT COUNT(*) FROM DISTRIBUTION WHERE NGO_ID = $1',
            [id]
        );
        
        if (parseInt(checkResult.rows[0].count) > 0) {
            // Soft delete - just deactivate
            const result = await pool.query(
                'UPDATE NGO SET Status = $1 WHERE NGO_ID = $2 RETURNING *',
                ['Inactive', id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'NGO not found' });
            }
            
            return res.json({ 
                success: true, 
                message: 'NGO deactivated successfully (has existing distributions)',
                data: result.rows[0] 
            });
        } else {
            // Hard delete - no distributions exist
            const result = await pool.query(
                'DELETE FROM NGO WHERE NGO_ID = $1 RETURNING *',
                [id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'NGO not found' });
            }
            
            res.json({ 
                success: true, 
                message: 'NGO deleted successfully',
                data: result.rows[0] 
            });
        }
    } catch (error) {
        console.error('Error deleting NGO:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get NGO performance report
exports.getNGOPerformance = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                n.NGO_ID,
                n.NGO_Name,
                n.Location,
                n.Contact_No,
                COUNT(DISTINCT d.Distribution_ID) as total_distributions,
                COALESCE(SUM(d.Quantity_Distributed), 0) as total_food_distributed,
                COUNT(DISTINCT d.Beneficiary_ID) as beneficiaries_served,
                COUNT(DISTINCT d.Donor_ID) as unique_donors,
                COUNT(DISTINCT d.Food_ID) as unique_food_items,
                MAX(d.Distribution_Date) as last_distribution_date
            FROM NGO n
            LEFT JOIN DISTRIBUTION d ON n.NGO_ID = d.NGO_ID AND d.Distribution_Status = 'Completed'
            WHERE n.Status = 'Active'
            GROUP BY n.NGO_ID, n.NGO_Name, n.Location, n.Contact_No
            ORDER BY total_food_distributed DESC
        `);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting NGO performance:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get NGO distribution history by date range
exports.getNGODistributionHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const { start_date, end_date } = req.query;
        
        let query = `
            SELECT 
                d.Distribution_Date,
                d.Quantity_Distributed,
                don.Donor_Name,
                f.Food_Type,
                b.Name as Beneficiary_Name,
                b.Area
            FROM DISTRIBUTION d
            JOIN DONOR don ON d.Donor_ID = don.Donor_ID
            JOIN FOOD f ON d.Food_ID = f.Food_ID
            JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
            WHERE d.NGO_ID = $1 AND d.Distribution_Status = 'Completed'
        `;
        
        const params = [id];
        let paramCount = 2;
        
        if (start_date) {
            query += ` AND d.Distribution_Date >= $${paramCount}`;
            params.push(start_date);
            paramCount++;
        }
        
        if (end_date) {
            query += ` AND d.Distribution_Date <= $${paramCount}`;
            params.push(end_date);
            paramCount++;
        }
        
        query += ` ORDER BY d.Distribution_Date DESC`;
        
        const result = await pool.query(query, params);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting NGO distribution history:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};