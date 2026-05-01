const pool = require('../config/database');

// Get all distributions
exports.getAllDistributions = async (req, res) => {
    try {
        // Use LEFT JOIN to show all distributions even if some references are missing
        const result = await pool.query(`
            SELECT 
                d.*, 
                COALESCE(don.Donor_Name, 'Unknown Donor') as Donor_Name,
                COALESCE(n.NGO_Name, 'Unknown NGO') as NGO_Name,
                COALESCE(f.Food_Type, 'Unknown Food') as Food_Type,
                COALESCE(b.Name, 'Unknown Beneficiary') as Beneficiary_Name
            FROM DISTRIBUTION d
            LEFT JOIN DONOR don ON d.Donor_ID = don.Donor_ID
            LEFT JOIN NGO n ON d.NGO_ID = n.NGO_ID
            LEFT JOIN FOOD f ON d.Food_ID = f.Food_ID
            LEFT JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
            ORDER BY d.Distribution_Date ASC
        `);
        
        console.log(`Found ${result.rows.length} distributions`); // Debug log
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting distributions:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get distribution by ID
exports.getDistributionById = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                d.*, 
                COALESCE(don.Donor_Name, 'Unknown Donor') as Donor_Name,
                COALESCE(n.NGO_Name, 'Unknown NGO') as NGO_Name,
                COALESCE(f.Food_Type, 'Unknown Food') as Food_Type,
                COALESCE(b.Name, 'Unknown Beneficiary') as Beneficiary_Name
            FROM DISTRIBUTION d
            LEFT JOIN DONOR don ON d.Donor_ID = don.Donor_ID
            LEFT JOIN NGO n ON d.NGO_ID = n.NGO_ID
            LEFT JOIN FOOD f ON d.Food_ID = f.Food_ID
            LEFT JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
            WHERE d.Distribution_ID = $1
        `, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Distribution not found' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error getting distribution by ID:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Create distribution
exports.createDistribution = async (req, res) => {
    const { donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed, notes } = req.body;
    
    console.log('Creating distribution:', { donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed }); // Debug log
    
    try {
        // Validate all required fields
        if (!donor_id || !ngo_id || !food_id || !beneficiary_id || !quantity_distributed) {
            return res.status(400).json({ 
                success: false, 
                error: 'Missing required fields: donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed are required' 
            });
        }
        
        // Check if food has enough quantity
        const foodCheck = await pool.query(
            'SELECT Quantity, Food_Type FROM FOOD WHERE Food_ID = $1',
            [food_id]
        );
        
        if (foodCheck.rows.length === 0) {
            return res.status(400).json({ success: false, error: 'Food item not found' });
        }
        
        if (foodCheck.rows[0].quantity < quantity_distributed) {
            return res.status(400).json({ 
                success: false, 
                error: `Insufficient quantity. Available: ${foodCheck.rows[0].quantity} kg, Requested: ${quantity_distributed} kg` 
            });
        }
        
        // Call the stored procedure
        await pool.query(
            'CALL Add_Distribution($1, $2, $3, $4, $5)',
            [donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed]
        );
        
        res.status(201).json({ success: true, message: 'Distribution completed successfully' });
    } catch (error) {
        console.error('Error creating distribution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get NGO wise distribution (GROUP BY)
exports.getNgoWiseDistribution = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                n.NGO_ID, 
                n.NGO_Name,
                COUNT(d.Distribution_ID) AS Total_Distributions,
                COALESCE(SUM(d.Quantity_Distributed), 0) AS Total_Food
            FROM DISTRIBUTION d
            LEFT JOIN NGO n ON d.NGO_ID = n.NGO_ID
            GROUP BY n.NGO_ID, n.NGO_Name
            ORDER BY Total_Distributions DESC
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting NGO wise distribution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get total distributed (Aggregate)
exports.getTotalDistributed = async (req, res) => {
    try {
        const result = await pool.query('SELECT COALESCE(SUM(Quantity_Distributed), 0) as total FROM DISTRIBUTION');
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error getting total distributed:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get combined details (JOIN)
exports.getCombinedDetails = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                COALESCE(d.Donor_Name, 'Unknown') as Donor_Name, 
                COALESCE(n.NGO_Name, 'Unknown') as NGO_Name, 
                COALESCE(f.Food_Type, 'Unknown') as Food_Type, 
                dis.Quantity_Distributed
            FROM DISTRIBUTION dis
            LEFT JOIN DONOR d ON dis.Donor_ID = d.Donor_ID
            LEFT JOIN NGO n ON dis.NGO_ID = n.NGO_ID
            LEFT JOIN FOOD f ON dis.Food_ID = f.Food_ID
            LIMIT 20
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting combined details:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get food with subquery
exports.getFoodWithSubquery = async (req, res) => {
    const quantity = req.query.quantity || 15;
    try {
        const result = await pool.query(`
            SELECT DISTINCT Food_Type FROM FOOD 
            WHERE Food_ID IN (
                SELECT Food_ID FROM DISTRIBUTION WHERE Quantity_Distributed > $1
            )
        `, [quantity]);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error getting food with subquery:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Call total food distributed function
exports.callTotalFoodDistributedFunction = async (req, res) => {
    try {
        const result = await pool.query('SELECT Total_Food_Distributed() as total');
        res.json({ success: true, total: result.rows[0].total });
    } catch (error) {
        console.error('Error calling total food distributed function:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Debug endpoint to check raw distribution data
exports.getRawDistributions = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM DISTRIBUTION ORDER BY Distribution_ID DESC');
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};