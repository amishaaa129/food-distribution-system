const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const donorRoutes = require('./routes/donors');
const ngoRoutes = require('./routes/ngos');
const foodRoutes = require('./routes/foods');
const beneficiaryRoutes = require('./routes/beneficiaries');
const distributionRoutes = require('./routes/distributions');
const userRoutes = require('./routes/users');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Routes
app.use('/api/donors', donorRoutes);
app.use('/api/ngos', ngoRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/beneficiaries', beneficiaryRoutes);
app.use('/api/distributions', distributionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);

// Dashboard stats endpoint
app.get('/api/dashboard/stats', async (req, res) => {
    const pool = require('./config/database');
    try {
        // Get counts
        const result = await pool.query(`
            SELECT 
                (SELECT COUNT(*) FROM DONOR WHERE Status = 'Active') as total_donors,
                (SELECT COUNT(*) FROM NGO WHERE Status = 'Active') as total_ngos,
                (SELECT COUNT(*) FROM BENEFICIARY) as total_beneficiaries,
                (SELECT COALESCE(SUM(Quantity), 0) FROM FOOD WHERE Status = 'Available') as total_food_available,
                (SELECT COALESCE(SUM(Quantity_Distributed), 0) FROM DISTRIBUTION WHERE Distribution_Status = 'Completed') as total_food_distributed,
                (SELECT Total_Food_Distributed()) as total_distributed_function,
                (SELECT COUNT(*) FROM DISTRIBUTION WHERE Distribution_Date >= CURRENT_DATE - INTERVAL '7 days') as distributions_last_week
        `);
        
        // Get JOIN query results (as per PDF)
        const joinResults = await pool.query(`
            SELECT d.Donor_Name, n.NGO_Name, f.Food_Type, dis.Quantity_Distributed
            FROM DISTRIBUTION dis
            JOIN DONOR d ON dis.Donor_ID = d.Donor_ID
            JOIN NGO n ON dis.NGO_ID = n.NGO_ID
            JOIN FOOD f ON dis.Food_ID = f.Food_ID
            LIMIT 10
        `);
        
        // Get GROUP BY results (as per PDF)
        const groupByResults = await pool.query(`
            SELECT NGO_ID, COUNT(Distribution_ID) AS Total_Distributions
            FROM DISTRIBUTION
            GROUP BY NGO_ID
        `);
        
        // Get HAVING clause results - NGOs with MORE THAN 3 distributions
        // Get HAVING clause results - NGOs with MORE THAN 3 distributions (all statuses)
        const havingResults = await pool.query(`
            SELECT 
                n.NGO_ID, 
                n.NGO_Name,
                COUNT(d.Distribution_ID) as count
            FROM DISTRIBUTION d
            JOIN NGO n ON d.NGO_ID = n.NGO_ID
            GROUP BY n.NGO_ID, n.NGO_Name
            HAVING COUNT(d.Distribution_ID) > 3
            ORDER BY count DESC
        `);
        
        // Get Subquery results (as per PDF)
        const subqueryResults = await pool.query(`
            SELECT Food_Type FROM FOOD
            WHERE Food_ID IN (SELECT Food_ID FROM DISTRIBUTION WHERE Quantity_Distributed > 15)
        `);
        
        // Get NGO Report View
        const ngoReport = await pool.query(`SELECT * FROM NGO_Distribution_Report`);
        
        // Get Donor Report View
        const donorReport = await pool.query(`SELECT * FROM Donor_Contribution_Report`);
        
        // Get recent distributions
        const recentDistributions = await pool.query(`
            SELECT d.*, don.Donor_Name, n.NGO_Name, f.Food_Type, b.Name as Beneficiary_Name
            FROM DISTRIBUTION d
            JOIN DONOR don ON d.Donor_ID = don.Donor_ID
            JOIN NGO n ON d.NGO_ID = n.NGO_ID
            JOIN FOOD f ON d.Food_ID = f.Food_ID
            JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
            ORDER BY d.Distribution_Date DESC
            LIMIT 10
        `);
        
        res.json({
            success: true,
            data: {
                counts: result.rows[0],
                totalDistributed: { total_distributed: result.rows[0].total_food_distributed },
                joinQueryResults: joinResults.rows,
                groupByResults: groupByResults.rows,
                havingResults: havingResults.rows,
                subqueryResults: subqueryResults.rows,
                ngoReport: ngoReport.rows,
                donorReport: donorReport.rows,
                recentDistributions: recentDistributions.rows,
                totalDistributedFunction: result.rows[0].total_distributed_function
            }
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Test stored procedure endpoint
// Test stored procedure endpoint
app.post('/api/distributions/add-with-procedure', async (req, res) => {
    const pool = require('./config/database');
    const { donor_id, ngo_id, food_id, beneficiary_id, quantity } = req.body;
    
    console.log('Received request:', { donor_id, ngo_id, food_id, beneficiary_id, quantity });
    
    try {
        // Validate input
        if (!donor_id || !ngo_id || !food_id || !beneficiary_id || !quantity) {
            return res.status(400).json({ 
                success: false, 
                error: 'Missing required fields' 
            });
        }
        
        // Call the stored procedure with 5 parameters
        await pool.query(
            'CALL Add_Distribution($1, $2, $3, $4, $5)',
            [donor_id, ngo_id, food_id, beneficiary_id, quantity]
        );
        
        res.json({ success: true, message: 'Distribution added successfully using stored procedure!' });
    } catch (error) {
        console.error('Stored procedure error:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});
// Test cursor endpoint
app.get('/api/food/process-cursor', async (req, res) => {
    const pool = require('./config/database');
    try {
        const result = await pool.query('SELECT * FROM process_all_food()');
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update food quantity endpoint (as per PDF)
app.put('/api/food/:id/update-quantity', async (req, res) => {
    const pool = require('./config/database');
    const { id } = req.params;
    const { quantity_to_subtract } = req.body;
    try {
        const result = await pool.query(
            'UPDATE FOOD SET Quantity = Quantity - $1 WHERE Food_ID = $2 RETURNING *',
            [quantity_to_subtract, id]
        );
        res.json({ success: true, message: 'Food quantity updated', data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete expired food endpoint (as per PDF)
app.delete('/api/food/delete-expired', async (req, res) => {
    const pool = require('./config/database');
    try {
        const result = await pool.query(
            "DELETE FROM FOOD WHERE Expiry_Date < CURRENT_DATE AND Status = 'Available' RETURNING *"
        );
        res.json({ success: true, deleted: result.rows, message: `${result.rows.length} expired items deleted` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Generate waste report endpoint
app.post('/api/reports/waste', async (req, res) => {
    const pool = require('./config/database');
    const { week_start } = req.body;
    try {
        await pool.query('CALL Generate_Waste_Report($1)', [week_start || null]);
        res.json({ success: true, message: 'Waste report generated' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get donor rank endpoint
app.get('/api/donors/:id/rank', async (req, res) => {
    const pool = require('./config/database');
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT Get_Donor_Rank($1) as rank', [id]);
        res.json({ success: true, rank: result.rows[0].rank });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get area distribution summary endpoint
app.get('/api/reports/area-summary', async (req, res) => {
    const pool = require('./config/database');
    const { area } = req.query;
    try {
        const result = await pool.query('SELECT * FROM Get_Area_Distribution_Summary($1)', [area || null]);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});