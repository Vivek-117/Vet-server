import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get all medicines with stock status
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT m.*,
                   CASE 
                       WHEN m.StockQuantity = 0 THEN 'Out of Stock'
                       WHEN m.StockQuantity <= 10 THEN 'Low Stock'
                       ELSE 'In Stock'
                   END as stock_status
            FROM medicines m
            ORDER BY m.MedicineName
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get low stock medicines
router.get('/low-stock', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT * FROM medicines 
            WHERE StockQuantity <= 10
            ORDER BY StockQuantity ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get medicine usage history
router.get('/:id/history', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                tm.QuantityUsed,
                tm.created_at as used_date,
                t.Description as treatment_description,
                p.Name as pet_name,
                o.Name as owner_name
            FROM treatment_medicine tm
            JOIN treatments t ON tm.TreatmentID = t.TreatmentID
            LEFT JOIN appointments a ON t.AppointmentID = a.AppointmentID
            LEFT JOIN pets p ON a.PetID = p.PetID
            LEFT JOIN owners o ON p.OwnerID = o.OwnerID
            WHERE tm.MedicineID = ?
            ORDER BY tm.created_at DESC
            LIMIT 20
        `, [req.params.id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create medicine
router.post('/', async (req, res) => {
    const { MedicineName, Price, StockQuantity, MinStockLevel, Unit } = req.body;
    try {
        const [result] = await pool.query(
                'INSERT INTO medicines (MedicineName, Price, StockQuantity, Unit) VALUES (?, ?, ?, ?)'
                [MedicineName, Price, StockQuantity, Unit]
        );
        res.json({ 
            MedicineID: result.insertId, 
            MedicineName, 
            Price, 
            StockQuantity, 
            MinStockLevel, 
            Unit 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update medicine
router.put('/:id', async (req, res) => {
    const { MedicineName, Price, MinStockLevel, Unit } = req.body;
    try {
        await pool.query(
            'UPDATE medicines SET MedicineName = ?, Price = ?, Unit = ? WHERE MedicineID = ?'
            [MedicineName, Price, Unit, req.params.id]
        );
        res.json({ message: 'Medicine updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update stock (add/remove)
router.put('/:id/stock', async (req, res) => {
    const { QuantityChange, Reason } = req.body;
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        // Update stock
        await connection.query(
            'UPDATE medicines SET StockQuantity = StockQuantity + ? WHERE MedicineID = ?',
            [QuantityChange, req.params.id]
        );
        
        // Get updated stock
        const [[medicine]] = await connection.query(
            'SELECT StockQuantity FROM medicines WHERE MedicineID = ?',
            [req.params.id]
        );
        
        await connection.commit();
        res.json({ 
            message: 'Stock updated',
            newStock: medicine.StockQuantity
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// Delete medicine
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM medicines WHERE MedicineID = ?', [req.params.id]);
        res.json({ message: 'Medicine deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;