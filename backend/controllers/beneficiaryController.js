const pool = require('../config/database');

// Get all beneficiaries
exports.getAllBeneficiaries = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM BENEFICIARY ORDER BY Beneficiary_ID ASC'
        );
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting beneficiaries:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get beneficiary by ID with distribution history
exports.getBeneficiaryById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const beneficiaryResult = await pool.query(
            'SELECT * FROM BENEFICIARY WHERE Beneficiary_ID = $1',
            [id]
        );
        
        if (beneficiaryResult.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Beneficiary not found' });
        }
        
        const distResult = await pool.query(`
            SELECT d.*, 
                   don.Donor_Name, 
                   n.NGO_Name, 
                   f.Food_Type,
                   f.Expiry_Date
            FROM DISTRIBUTION d
            JOIN DONOR don ON d.Donor_ID = don.Donor_ID
            JOIN NGO n ON d.NGO_ID = n.NGO_ID
            JOIN FOOD f ON d.Food_ID = f.Food_ID
            WHERE d.Beneficiary_ID = $1 AND d.Distribution_Status = 'Completed'
            ORDER BY d.Distribution_Date DESC
        `, [id]);
        
        const summaryResult = await pool.query(`
            SELECT 
                COUNT(*) as total_received,
                COALESCE(SUM(Quantity_Distributed), 0) as total_quantity_received,
                COUNT(DISTINCT NGO_ID) as ngos_served,
                MAX(Distribution_Date) as last_received_date
            FROM DISTRIBUTION
            WHERE Beneficiary_ID = $1 AND Distribution_Status = 'Completed'
        `, [id]);
        
        res.json({ 
            success: true, 
            data: {
                ...beneficiaryResult.rows[0],
                distribution_history: distResult.rows,
                summary: summaryResult.rows[0]
            }
        });
    } catch (error) {
        console.error('Error getting beneficiary by ID:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Create new beneficiary
exports.createBeneficiary = async (req, res) => {
    try {
        const { name, area, contact_no, age, family_size, income_group } = req.body;
        
        if (!name || !area || !contact_no) {
            return res.status(400).json({ 
                success: false, 
                error: 'Name, Area, and Contact Number are required' 
            });
        }
        
        if (age && (age < 0 || age > 150)) {
            return res.status(400).json({ 
                success: false, 
                error: 'Age must be between 0 and 150' 
            });
        }
        
        const result = await pool.query(
            `INSERT INTO BENEFICIARY (Name, Area, Contact_No, Age, Family_Size, Income_Group) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING *`,
            [name, area, contact_no, age || null, family_size || 1, income_group || 'Below Poverty Line']
        );
        
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error creating beneficiary:', error);
        
        if (error.code === '23505' && error.constraint === 'beneficiary_contact_no_key') {
            return res.status(400).json({ 
                success: false, 
                error: 'Contact number already exists for another beneficiary' 
            });
        }
        
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update beneficiary
exports.updateBeneficiary = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, area, contact_no, age, family_size, income_group } = req.body;
        
        const result = await pool.query(
            `UPDATE BENEFICIARY 
             SET Name = COALESCE($1, Name),
                 Area = COALESCE($2, Area),
                 Contact_No = COALESCE($3, Contact_No),
                 Age = COALESCE($4, Age),
                 Family_Size = COALESCE($5, Family_Size),
                 Income_Group = COALESCE($6, Income_Group)
             WHERE Beneficiary_ID = $7 
             RETURNING *`,
            [name, area, contact_no, age, family_size, income_group, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Beneficiary not found' });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error updating beneficiary:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Delete beneficiary (soft delete by adding is_active flag, or hard delete if no distributions)
exports.deleteBeneficiary = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if beneficiary has received any distributions
        const checkResult = await pool.query(
            'SELECT COUNT(*) FROM DISTRIBUTION WHERE Beneficiary_ID = $1',
            [id]
        );
        
        const distributionCount = parseInt(checkResult.rows[0].count);
        
        if (distributionCount > 0) {
            // If has distributions, tell user to archive instead of delete
            return res.status(400).json({ 
                success: false, 
                error: `Cannot delete beneficiary. This beneficiary has received ${distributionCount} food distribution(s). They can be marked as inactive instead.` 
            });
        }
        
        // No distributions, safe to delete
        const result = await pool.query(
            'DELETE FROM BENEFICIARY WHERE Beneficiary_ID = $1 RETURNING *',
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Beneficiary not found' });
        }
        
        res.json({ 
            success: true, 
            message: 'Beneficiary deleted successfully',
            data: result.rows[0] 
        });
    } catch (error) {
        console.error('Error deleting beneficiary:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get beneficiary statistics by area
exports.getBeneficiaryStatsByArea = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                Area,
                COUNT(*) as total_beneficiaries,
                ROUND(AVG(Age), 1) as avg_age,
                ROUND(AVG(Family_Size), 1) as avg_family_size,
                SUM(CASE WHEN Income_Group = 'Below Poverty Line' THEN 1 ELSE 0 END) as bpl_count,
                SUM(CASE WHEN Income_Group = 'Low Income' THEN 1 ELSE 0 END) as low_income_count,
                SUM(CASE WHEN Income_Group = 'Middle Income' THEN 1 ELSE 0 END) as middle_income_count
            FROM BENEFICIARY
            GROUP BY Area
            ORDER BY total_beneficiaries DESC
        `);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting beneficiary stats by area:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get beneficiaries who haven't received food in last N days
exports.getInactiveBeneficiaries = async (req, res) => {
    try {
        const { days = 30 } = req.query;
        
        const result = await pool.query(`
            SELECT b.*, 
                   MAX(d.Distribution_Date) as last_received_date,
                   COUNT(d.Distribution_ID) as total_received
            FROM BENEFICIARY b
            LEFT JOIN DISTRIBUTION d ON b.Beneficiary_ID = d.Beneficiary_ID 
                AND d.Distribution_Status = 'Completed'
            GROUP BY b.Beneficiary_ID
            HAVING MAX(d.Distribution_Date) < CURRENT_DATE - INTERVAL '${days} days' 
                OR MAX(d.Distribution_Date) IS NULL
            ORDER BY last_received_date NULLS FIRST
        `);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting inactive beneficiaries:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get beneficiaries by income group with distribution summary
exports.getBeneficiariesByIncomeGroup = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                b.Income_Group,
                COUNT(DISTINCT b.Beneficiary_ID) as total_beneficiaries,
                COUNT(DISTINCT d.Distribution_ID) as total_distributions,
                COALESCE(SUM(d.Quantity_Distributed), 0) as total_food_received,
                COALESCE(ROUND(AVG(d.Quantity_Distributed), 2), 0) as avg_food_per_distribution
            FROM BENEFICIARY b
            LEFT JOIN DISTRIBUTION d ON b.Beneficiary_ID = d.Beneficiary_ID 
                AND d.Distribution_Status = 'Completed'
            GROUP BY b.Income_Group
            ORDER BY 
                CASE b.Income_Group
                    WHEN 'Below Poverty Line' THEN 1
                    WHEN 'Low Income' THEN 2
                    WHEN 'Middle Income' THEN 3
                END
        `);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting beneficiaries by income group:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Search beneficiaries by name or area
exports.searchBeneficiaries = async (req, res) => {
    try {
        const { q } = req.query;
        
        if (!q) {
            return res.status(400).json({ success: false, error: 'Search query is required' });
        }
        
        const result = await pool.query(
            `SELECT * FROM BENEFICIARY 
             WHERE Name ILIKE $1 OR Area ILIKE $1 OR Contact_No ILIKE $1
             ORDER BY Name ASC
             LIMIT 50`,
            [`%${q}%`]
        );
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error searching beneficiaries:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get top beneficiaries by food received
exports.getTopBeneficiaries = async (req, res) => {
    try {
        const { limit = 10 } = req.query;
        
        const result = await pool.query(`
            SELECT 
                b.Beneficiary_ID,
                b.Name,
                b.Area,
                b.Income_Group,
                COUNT(d.Distribution_ID) as times_served,
                COALESCE(SUM(d.Quantity_Distributed), 0) as total_food_received
            FROM BENEFICIARY b
            LEFT JOIN DISTRIBUTION d ON b.Beneficiary_ID = d.Beneficiary_ID 
                AND d.Distribution_Status = 'Completed'
            GROUP BY b.Beneficiary_ID, b.Name, b.Area, b.Income_Group
            HAVING COUNT(d.Distribution_ID) > 0
            ORDER BY total_food_received DESC
            LIMIT $1
        `, [limit]);
        
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting top beneficiaries:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};