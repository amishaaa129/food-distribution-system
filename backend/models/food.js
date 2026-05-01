const pool = require('../config/database');

class Food {
    static async getAll() {
        const result = await pool.query(
            `SELECT f.*, d.Donor_Name 
             FROM FOOD f
             LEFT JOIN DONOR d ON f.Donor_ID = d.Donor_ID
             ORDER BY f.Expiry_Date ASC`
        );
        return result.rows;
    }
    
    static async getById(id) {
        const result = await pool.query(
            `SELECT f.*, d.Donor_Name 
             FROM FOOD f
             LEFT JOIN DONOR d ON f.Donor_ID = d.Donor_ID
             WHERE f.Food_ID = $1`,
            [id]
        );
        return result.rows[0];
    }
    
    static async getAvailable() {
        const result = await pool.query(
            `SELECT * FROM FOOD 
             WHERE Status = 'Available' AND Expiry_Date >= CURRENT_DATE
             ORDER BY Expiry_Date ASC`
        );
        return result.rows;
    }
    
    static async create(foodData) {
        const { food_type, quantity, expiry_date, donor_id, storage_location } = foodData;
        const result = await pool.query(
            `INSERT INTO FOOD (Food_Type, Quantity, Expiry_Date, Donor_ID, Storage_Location) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [food_type, quantity, expiry_date, donor_id, storage_location]
        );
        return result.rows[0];
    }
    
    static async update(id, foodData) {
        const { food_type, quantity, expiry_date, storage_location, status } = foodData;
        const result = await pool.query(
            `UPDATE FOOD 
             SET Food_Type = $1, Quantity = $2, Expiry_Date = $3, 
                 Storage_Location = $4, Status = $5
             WHERE Food_ID = $6 
             RETURNING *`,
            [food_type, quantity, expiry_date, storage_location, status, id]
        );
        return result.rows[0];
    }
    
    static async delete(id) {
        const result = await pool.query(
            'DELETE FROM FOOD WHERE Food_ID = $1 RETURNING *',
            [id]
        );
        return result.rows[0];
    }
    
    // Update quantity after distribution (as per PDF)
    static async updateQuantity(id, quantityToSubtract) {
        const result = await pool.query(
            'UPDATE FOOD SET Quantity = Quantity - $1 WHERE Food_ID = $2 RETURNING *',
            [quantityToSubtract, id]
        );
        return result.rows[0];
    }
    
    // Delete expired food (as per PDF)
    static async deleteExpired() {
        const result = await pool.query(
            "DELETE FROM FOOD WHERE Expiry_Date < CURRENT_DATE RETURNING *"
        );
        return result.rows;
    }
}

module.exports = Food;