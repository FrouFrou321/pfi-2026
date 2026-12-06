import pool from '#infrastructure/db.js';
import { handleDBError } from '#utils/handle-db-errors.js';

const UserModel = {

    selectClients: async () => {
        try {
            return await pool.query(
                'SELECT id, company_name, company_logo, email, phone, revoked FROM user WHERE role = 1 ORDER BY company_name, email'
            );
        } catch (err) {
            handleDBError(err);
        }
    },

    insertClient: async ({ apiKeyHash, passwordHash, companyName, companyLogo, email, phone }) => {
        try {
            const result = await pool.query(
                `INSERT INTO user (hash, pass_hash, company_name, company_logo, email, phone, role, revoked)
                 VALUES (:hash, :pass_hash, :company_name, :company_logo, :email, :phone, 1, 0)`,
                {
                    hash: apiKeyHash,
                    pass_hash: passwordHash,
                    company_name: companyName,
                    company_logo: companyLogo,
                    email,
                    phone: phone || null
                }
            );
            return Number(result.insertId);
        } catch (err) {
            handleDBError(err);
        }
    },

    selectClientById: async (id) => {
        try {
            const [client] = await pool.query(
                'SELECT id, company_name, company_logo, email, phone, revoked FROM user WHERE id = :id AND role = 1',
                { id }
            );
            return client;
        } catch (err) {
            handleDBError(err);
        }
    },

    updateClient: async (id, fields) => {
        const assignments = [];
        const params = { id };

        if (Object.hasOwn(fields, 'companyName')) {
            assignments.push('company_name = :company_name');
            params.company_name = fields.companyName;
        }
        if (Object.hasOwn(fields, 'email')) {
            assignments.push('email = :email');
            params.email = fields.email;
        }
        if (Object.hasOwn(fields, 'companyLogo')) {
            assignments.push('company_logo = :company_logo');
            params.company_logo = fields.companyLogo;
        }
        if (Object.hasOwn(fields, 'passwordHash')) {
            assignments.push('pass_hash = :pass_hash');
            params.pass_hash = fields.passwordHash;
        }
        if (Object.hasOwn(fields, 'phone')) {
            assignments.push('phone = :phone');
            params.phone = fields.phone || null;
        }
        if (Object.hasOwn(fields, 'suspended')) {
            assignments.push('revoked = :revoked');
            params.revoked = fields.suspended ? 1 : 0;
        }

        try {
            const result = await pool.query(
                `UPDATE user SET ${assignments.join(', ')} WHERE id = :id AND role = 1`,
                params
            );
            return result.affectedRows > 0;
        } catch (err) {
            handleDBError(err);
        }
    },

    updateClientApiKey: async (id, hash) => {
        try {
            const result = await pool.query(
                'UPDATE user SET hash = :hash WHERE id = :id AND role = 1',
                { id, hash }
            );
            return result.affectedRows > 0;
        } catch (err) {
            handleDBError(err);
        }
    },

    deleteClient: async (id) => {
        try {
            const result = await pool.query(
                'DELETE FROM user WHERE id = :id AND role = 1',
                { id }
            );
            return result.affectedRows > 0;
        } catch (err) {
            handleDBError(err);
        }
    },

    selectByHash: async (hash) => {
        
        try{
            
            const params = {
                hash
            };

            // const [row] = va extraire la première ligne avec les données
            const [row] = await pool.query("SELECT id, role FROM user WHERE hash = :hash and revoked = 0", params);
            return row; // MariaDB retourne un tableau de résultats

        } catch(err) {

            handleDBError(err);
            
        }  
    },

    selectByEmail: async (email) => {
        
        try{
            
            const params = {
                email
            };

            // const [row] = va extraire la première ligne avec les données
            const [row] = await pool.query("SELECT id, role, pass_hash FROM user WHERE email = :email and revoked = 0", params);
            return row; // MariaDB retourne un tableau de résultats

        } catch(err) {

            handleDBError(err);
            
        }  
    },    
    
};

export default UserModel;