import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT b.BillID,
            b.Amount,
            DATE_FORMAT(b.Date, '%Y-%m-%d') as Date,
            b.OwnerID,
            b.Description,
            b.Status,
            o.Name as owner_name,
            o.Phone as owner_phone
            , o.Name as owner_name, o.Phone as owner_phone
            FROM bills b
            JOIN owners o ON b.OwnerID = o.OwnerID
            ORDER BY b.BillID DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { OwnerID, Amount, Date, Description } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO bills (OwnerID, Amount, Date, Description) VALUES (?, ?, ?, ?)',
            [OwnerID, Amount, Date, Description]
        );
        res.json({ BillID: result.insertId, OwnerID, Amount, Date, Description, Status: 'Pending' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    const { Status } = req.body;
    try {
        await pool.query('UPDATE bills SET Status = ? WHERE BillID = ?', [Status, req.params.id]);
        res.json({ message: 'Bill updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM bills WHERE BillID = ?', [req.params.id]);
        res.json({ message: 'Bill deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;