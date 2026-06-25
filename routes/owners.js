import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT o.*, COUNT(p.PetID) as pet_count 
            FROM owners o 
            LEFT JOIN pets p ON o.OwnerID = p.OwnerID 
            GROUP BY o.OwnerID
            ORDER BY o.OwnerID DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM owners WHERE OwnerID = ?', [req.params.id]);
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { Name, Phone, Email, Address } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO owners (Name, Phone, Email, Address) VALUES (?, ?, ?, ?)',
            [Name, Phone, Email, Address]
        );
        res.json({ OwnerID: result.insertId, Name, Phone, Email, Address });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    const { Name, Phone, Email, Address } = req.body;
    try {
        await pool.query(
            'UPDATE owners SET Name = ?, Phone = ?, Email = ?, Address = ? WHERE OwnerID = ?',
            [Name, Phone, Email, Address, req.params.id]
        );
        res.json({ message: 'Owner updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM owners WHERE OwnerID = ?', [req.params.id]);
        res.json({ message: 'Owner deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;