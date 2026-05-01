const pool = require('../config/database');

class Donor {
    static async getAll() {
        const result = await pool.query(
            'SELECT * FROM DONOR WHERE Status = $1 ORDER BY Donor_ID DESC',
            ['Active']
        );
        return result.rows;
    }
    
    static async getById(id) {
        const result = await pool.query(
            'SELECT * FROM DONOR WHERE Donor_ID = $1',
            [id]
        );
        return result.rows[0];
    }
    
    static async create(donorData) {
        const { donor_name, donor_type, contact_no, address, email } = donorData;
        const result = await pool.query(
            `INSERT INTO DONOR (Donor_Name, Donor_Type, Contact_No, Address, Email) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [donor_name, donor_type, contact_no, address, email]
        );
        return result.rows[0];
    }
    
    static async update(id, donorData) {
        const { donor_name, donor_type, contact_no, address, email, status } = donorData;
        const result = await pool.query(
            `UPDATE DONOR 
             SET Donor_Name = $1, Donor_Type = $2, Contact_No = $3, 
                 Address = $4, Email = $5, Status = $6
             WHERE Donor_ID = $7 
             RETURNING *`,
            [donor_name, donor_type, contact_no, address, email, status, id]
        );
        return result.rows[0];
    }
    
    static async delete(id) {
        const result = await pool.query(
            'UPDATE DONOR SET Status = $1 WHERE Donor_ID = $2 RETURNING *',
            ['Inactive', id]
        );
        return result.rows[0];
    }
}

module.exports = Donor;