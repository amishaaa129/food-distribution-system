const pool = require('../config/database');

class NGO {
    static async getAll() {
        const result = await pool.query(
            'SELECT * FROM NGO WHERE Status = $1 ORDER BY NGO_ID DESC',
            ['Active']
        );
        return result.rows;
    }
    
    static async getById(id) {
        const result = await pool.query(
            'SELECT * FROM NGO WHERE NGO_ID = $1',
            [id]
        );
        return result.rows[0];
    }
    
    static async create(ngoData) {
        const { ngo_name, location, contact_no, email, registration_number } = ngoData;
        const result = await pool.query(
            `INSERT INTO NGO (NGO_Name, Location, Contact_No, Email, Registration_Number) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [ngo_name, location, contact_no, email, registration_number]
        );
        return result.rows[0];
    }
    
    static async update(id, ngoData) {
        const { ngo_name, location, contact_no, email, registration_number, status } = ngoData;
        const result = await pool.query(
            `UPDATE NGO 
             SET NGO_Name = $1, Location = $2, Contact_No = $3, 
                 Email = $4, Registration_Number = $5, Status = $6
             WHERE NGO_ID = $7 
             RETURNING *`,
            [ngo_name, location, contact_no, email, registration_number, status, id]
        );
        return result.rows[0];
    }
    
    static async delete(id) {
        const result = await pool.query(
            'UPDATE NGO SET Status = $1 WHERE NGO_ID = $2 RETURNING *',
            ['Inactive', id]
        );
        return result.rows[0];
    }
}

module.exports = NGO;