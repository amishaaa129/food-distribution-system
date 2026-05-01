const pool = require('../config/database');

class Beneficiary {
    static async getAll() {
        const result = await pool.query(
            'SELECT * FROM BENEFICIARY ORDER BY Beneficiary_ID DESC'
        );
        return result.rows;
    }
    
    static async getById(id) {
        const result = await pool.query(
            'SELECT * FROM BENEFICIARY WHERE Beneficiary_ID = $1',
            [id]
        );
        return result.rows[0];
    }
    
    static async create(beneficiaryData) {
        const { name, area, contact_no, age, family_size, income_group } = beneficiaryData;
        const result = await pool.query(
            `INSERT INTO BENEFICIARY (Name, Area, Contact_No, Age, Family_Size, Income_Group) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING *`,
            [name, area, contact_no, age, family_size, income_group]
        );
        return result.rows[0];
    }
    
    static async update(id, beneficiaryData) {
        const { name, area, contact_no, age, family_size, income_group } = beneficiaryData;
        const result = await pool.query(
            `UPDATE BENEFICIARY 
             SET Name = $1, Area = $2, Contact_No = $3, 
                 Age = $4, Family_Size = $5, Income_Group = $6
             WHERE Beneficiary_ID = $7 
             RETURNING *`,
            [name, area, contact_no, age, family_size, income_group, id]
        );
        return result.rows[0];
    }
    
    static async delete(id) {
        const result = await pool.query(
            'DELETE FROM BENEFICIARY WHERE Beneficiary_ID = $1 RETURNING *',
            [id]
        );
        return result.rows[0];
    }
}

module.exports = Beneficiary;