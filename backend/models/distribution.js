const pool = require('../config/database');

class Distribution {
    static async getAll() {
        const result = await pool.query(
            `SELECT d.*, 
                    don.Donor_Name, 
                    n.NGO_Name, 
                    f.Food_Type, 
                    b.Name as Beneficiary_Name
             FROM DISTRIBUTION d
             JOIN DONOR don ON d.Donor_ID = don.Donor_ID
             JOIN NGO n ON d.NGO_ID = n.NGO_ID
             JOIN FOOD f ON d.Food_ID = f.Food_ID
             JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
             ORDER BY d.Distribution_Date DESC`
        );
        return result.rows;
    }
    
    static async getById(id) {
        const result = await pool.query(
            `SELECT d.*, 
                    don.Donor_Name, don.Donor_Type,
                    n.NGO_Name, n.Location,
                    f.Food_Type, f.Quantity as Original_Quantity,
                    b.Name as Beneficiary_Name, b.Area
             FROM DISTRIBUTION d
             JOIN DONOR don ON d.Donor_ID = don.Donor_ID
             JOIN NGO n ON d.NGO_ID = n.NGO_ID
             JOIN FOOD f ON d.Food_ID = f.Food_ID
             JOIN BENEFICIARY b ON d.Beneficiary_ID = b.Beneficiary_ID
             WHERE d.Distribution_ID = $1`,
            [id]
        );
        return result.rows[0];
    }
    
    static async create(distributionData) {
        const { donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed, notes } = distributionData;
        
        // Call the stored procedure
        await pool.query(
            'CALL Add_Distribution($1, $2, $3, $4, $5, $6)',
            [null, donor_id, ngo_id, food_id, beneficiary_id, quantity_distributed]
        );
        
        // Get the latest distribution
        const result = await pool.query(
            'SELECT * FROM DISTRIBUTION ORDER BY Distribution_ID DESC LIMIT 1'
        );
        return result.rows[0];
    }
    
    // Get NGO-wise distribution (GROUP BY as per PDF)
    static async getNgoWiseDistribution() {
        const result = await pool.query(
            `SELECT NGO_ID, COUNT(Distribution_ID) AS Total_Distributions
             FROM DISTRIBUTION
             GROUP BY NGO_ID`
        );
        return result.rows;
    }
    
    // Get NGOs with more than N distributions (HAVING as per PDF)
    static async getNgosWithMultipleDistributions(minCount = 1) {
        const result = await pool.query(
            `SELECT NGO_ID, COUNT(Distribution_ID) as distribution_count
             FROM DISTRIBUTION
             GROUP BY NGO_ID
             HAVING COUNT(Distribution_ID) > $1`,
            [minCount]
        );
        return result.rows;
    }
    
    // Get total distributed (Aggregate as per PDF)
    static async getTotalDistributed() {
        const result = await pool.query(
            'SELECT SUM(Quantity_Distributed) AS Total_Distributed FROM DISTRIBUTION'
        );
        return result.rows[0];
    }
    
    // Join query as per PDF
    static async getCombinedDetails() {
        const result = await pool.query(
            `SELECT d.Donor_Name, n.NGO_Name, f.Food_Type, dis.Quantity_Distributed
             FROM DISTRIBUTION dis
             JOIN DONOR d ON dis.Donor_ID = d.Donor_ID
             JOIN NGO n ON dis.NGO_ID = n.NGO_ID
             JOIN FOOD f ON dis.Food_ID = f.Food_ID`
        );
        return result.rows;
    }
    
    // Subquery as per PDF
    static async getFoodWithQuantityDistributedAbove(quantity = 15) {
        const result = await pool.query(
            `SELECT Food_Type 
             FROM FOOD 
             WHERE Food_ID IN (
                 SELECT Food_ID FROM DISTRIBUTION WHERE Quantity_Distributed > $1
             )`,
            [quantity]
        );
        return result.rows;
    }
}

module.exports = Distribution;