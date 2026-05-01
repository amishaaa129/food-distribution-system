const pool = require('../config/database');

// Get all food items
exports.getAllFood = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT f.*, d.Donor_Name, d.Donor_Type
            FROM FOOD f
            LEFT JOIN DONOR d ON f.Donor_ID = d.Donor_ID
            ORDER BY f.Food_ID ASC
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting food items:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get available food items (not expired and not distributed)
exports.getAvailableFood = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT f.*, d.Donor_Name, d.Donor_Type
            FROM FOOD f
            LEFT JOIN DONOR d ON f.Donor_ID = d.Donor_ID
            WHERE f.Status = 'Available' 
              AND f.Expiry_Date >= CURRENT_DATE
              AND f.Quantity > 0
            ORDER BY f.Expiry_Date ASC
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting available food:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get food by ID
exports.getFoodById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(`
            SELECT f.*, d.Donor_Name, d.Donor_Type, d.Contact_No as Donor_Contact
            FROM FOOD f
            LEFT JOIN DONOR d ON f.Donor_ID = d.Donor_ID
            WHERE f.Food_ID = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Food item not found' });
        }
        
        // Get distribution history for this food item
        const distResult = await pool.query(`
            SELECT d.*, n.NGO_Name, b.Name as Beneficiary_Name
            FROM DISTRIBUTION d
            LEFT JOIN NGO n ON d.NGO_ID = n.NGO_ID
            LEFT JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
            WHERE d.Food_ID = $1
            ORDER BY d.Distribution_Date DESC
        `, [id]);
        
        res.json({ 
            success: true, 
            data: {
                ...result.rows[0],
                distribution_history: distResult.rows
            }
        });
    } catch (error) {
        console.error('Error getting food by ID:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Create new food item
exports.createFood = async (req, res) => {
    try {
        const { food_type, quantity, expiry_date, donor_id, storage_location } = req.body;
        
        // Validate required fields
        if (!food_type || !quantity || !expiry_date) {
            return res.status(400).json({ 
                success: false, 
                error: 'Food Type, Quantity, and Expiry Date are required' 
            });
        }
        
        if (quantity <= 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'Quantity must be greater than 0' 
            });
        }
        
        const result = await pool.query(
            `INSERT INTO FOOD (Food_Type, Quantity, Expiry_Date, Donor_ID, Storage_Location, Status) 
             VALUES ($1, $2, $3, $4, $5, 'Available') 
             RETURNING *`,
            [food_type, quantity, expiry_date, donor_id || null, storage_location || null]
        );
        
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error creating food item:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update food item
exports.updateFood = async (req, res) => {
    try {
        const { id } = req.params;
        const { food_type, quantity, expiry_date, storage_location, status } = req.body;
        
        const result = await pool.query(
            `UPDATE FOOD 
             SET Food_Type = COALESCE($1, Food_Type),
                 Quantity = COALESCE($2, Quantity),
                 Expiry_Date = COALESCE($3, Expiry_Date),
                 Storage_Location = COALESCE($4, Storage_Location),
                 Status = COALESCE($5, Status)
             WHERE Food_ID = $6 
             RETURNING *`,
            [food_type, quantity, expiry_date, storage_location, status, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Food item not found' });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error updating food item:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Delete food item (soft delete - set status to 'Wasted' or 'Expired')
exports.deleteFood = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if food item has been used in distributions
        const checkResult = await pool.query(
            'SELECT COUNT(*) FROM DISTRIBUTION WHERE Food_ID = $1',
            [id]
        );
        
        if (parseInt(checkResult.rows[0].count) > 0) {
            // Soft delete - mark as wasted
            const result = await pool.query(
                'UPDATE FOOD SET Status = $1 WHERE Food_ID = $2 RETURNING *',
                ['Wasted', id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'Food item not found' });
            }
            
            return res.json({ 
                success: true, 
                message: 'Food item marked as Wasted (has existing distributions)',
                data: result.rows[0] 
            });
        } else {
            // Hard delete - no distributions exist
            const result = await pool.query(
                'DELETE FROM FOOD WHERE Food_ID = $1 RETURNING *',
                [id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'Food item not found' });
            }
            
            res.json({ 
                success: true, 
                message: 'Food item deleted successfully',
                data: result.rows[0] 
            });
        }
    } catch (error) {
        console.error('Error deleting food item:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update food quantity after distribution
exports.updateQuantity = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity_to_subtract } = req.body;
        
        if (!quantity_to_subtract || quantity_to_subtract <= 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'Valid quantity to subtract is required' 
            });
        }
        
        const currentResult = await pool.query(
            'SELECT Quantity, Food_Type FROM FOOD WHERE Food_ID = $1',
            [id]
        );
        
        if (currentResult.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Food item not found' });
        }
        
        const currentQuantity = currentResult.rows[0].quantity;
        
        if (currentQuantity < quantity_to_subtract) {
            return res.status(400).json({ 
                success: false, 
                error: `Insufficient quantity. Available: ${currentQuantity}, Requested: ${quantity_to_subtract}` 
            });
        }
        
        const result = await pool.query(
            'UPDATE FOOD SET Quantity = Quantity - $1 WHERE Food_ID = $2 RETURNING *',
            [quantity_to_subtract, id]
        );
        
        if (result.rows[0].quantity === 0) {
            await pool.query(
                'UPDATE FOOD SET Status = $1 WHERE Food_ID = $2',
                ['Distributed', id]
            );
            result.rows[0].status = 'Distributed';
        }
        
        res.json({ 
            success: true, 
            message: `Updated ${currentResult.rows[0].food_type} quantity by -${quantity_to_subtract} kg`,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating quantity:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Delete expired food
exports.deleteExpired = async (req, res) => {
    try {
        const result = await pool.query(
            "UPDATE FOOD SET Status = 'Expired' WHERE Expiry_Date < CURRENT_DATE AND Status = 'Available' RETURNING *"
        );
        
        res.json({ 
            success: true, 
            message: `${result.rows.length} expired food items marked as expired`,
            deleted: result.rows 
        });
    } catch (error) {
        console.error('Error deleting expired food:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};