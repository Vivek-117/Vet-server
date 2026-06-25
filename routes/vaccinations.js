import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
            v.VaccineID,
            v.VaccineName,
            DATE_FORMAT(v.Date, '%Y-%m-%d') as Date,
            v.PetID,
            DATE_FORMAT(v.NextDueDate, '%Y-%m-%d') as NextDueDate,
                p.Name as pet_name, p.Type as pet_type
            FROM vaccinations v
            JOIN pets p ON v.PetID = p.PetID
            ORDER BY v.VaccineID DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { PetID, VaccineName, Date, NextDueDate } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO vaccinations (PetID, VaccineName, Date, NextDueDate) VALUES (?, ?, ?, ?)',
            [PetID, VaccineName, Date, NextDueDate]
        );
        res.json({ VaccineID: result.insertId, PetID, VaccineName, Date, NextDueDate });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;