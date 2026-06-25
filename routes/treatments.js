import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get all treatments with pet info and prescription details
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                t.TreatmentID,
                t.Description,
                t.Cost,
                DATE_FORMAT(a.Date, '%Y-%m-%d') as appointment_date,
                a.Time as appointment_time,
                a.AppointmentID,
                p.PetID,
                p.Name as pet_name,
                p.Type as pet_type,
                o.Name as owner_name,
                v.Name as vet_name,
                v.VetID
            FROM treatments t
            LEFT JOIN appointments a ON t.AppointmentID = a.AppointmentID
            LEFT JOIN pets p ON a.PetID = p.PetID
            LEFT JOIN owners o ON p.OwnerID = o.OwnerID
            LEFT JOIN veterinarians v ON a.VetID = v.VetID
            ORDER BY t.TreatmentID DESC
        `);
        
        // Get prescriptions for each treatment
        for (let treatment of rows) {
            const [prescriptions] = await pool.query(`
                SELECT tm.*, m.MedicineName, m.Unit
                FROM treatment_medicine tm
                JOIN medicines m ON tm.MedicineID = m.MedicineID
                WHERE tm.TreatmentID = ?
            `, [treatment.TreatmentID]);
            treatment.prescriptions = prescriptions;
        }
        
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single treatment with full prescription
router.get('/:id', async (req, res) => {
    try {
        const [treatment] = await pool.query(`
            SELECT t.*, DATE_FORMAT(a.Date, '%Y-%m-%d') as appointment_date,
                   p.Name as pet_name, o.Name as owner_name
            FROM treatments t
            LEFT JOIN appointments a ON t.AppointmentID = a.AppointmentID
            LEFT JOIN pets p ON a.PetID = p.PetID
            LEFT JOIN owners o ON p.OwnerID = o.OwnerID
            WHERE t.TreatmentID = ?
        `, [req.params.id]);

        const [prescriptions] = await pool.query(`
            SELECT tm.*, m.MedicineName, m.Price, m.Unit
            FROM treatment_medicine tm
            JOIN medicines m ON tm.MedicineID = m.MedicineID
            WHERE tm.TreatmentID = ?
        `, [req.params.id]);

        res.json({
            ...treatment[0],
            prescriptions
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create treatment with prescription
router.post('/', async (req, res) => {
    const { AppointmentID, Description, Cost, Prescriptions } = req.body;
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        // 1. Create treatment
        const [result] = await connection.query(
            'INSERT INTO treatments (Description, Cost, AppointmentID) VALUES (?, ?, ?)',
            [Description, Cost, AppointmentID]
        );
        const TreatmentID = result.insertId;
        
        // 2. Add prescriptions and deduct stock
        if (Prescriptions && Prescriptions.length > 0) {
            for (const pres of Prescriptions) {
                // Insert prescription
                await connection.query(
                    'INSERT INTO treatment_medicine (TreatmentID, MedicineID, QuantityUsed) VALUES (?, ?, ?)',
                    [TreatmentID, pres.MedicineID, pres.QuantityUsed]
                );
                
                // Deduct stock
                await connection.query(
                    'UPDATE medicines SET StockQuantity = StockQuantity - ? WHERE MedicineID = ?',
                    [pres.QuantityUsed, pres.MedicineID]
                );
            }
        }
        
        await connection.commit();
        res.json({ 
            TreatmentID, 
            Description, 
            Cost, 
            AppointmentID,
            Prescriptions: Prescriptions || [],
            message: 'Treatment and prescription created'
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// Update treatment with prescription changes
router.put('/:id', async (req, res) => {
    const { Description, Cost, Prescriptions } = req.body;
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        // Update treatment
        await connection.query(
            'UPDATE treatments SET Description = ?, Cost = ? WHERE TreatmentID = ?',
            [Description, Cost, req.params.id]
        );
        
        // Restore old stock
        const [currentPrescriptions] = await connection.query(
            'SELECT MedicineID, QuantityUsed FROM treatment_medicine WHERE TreatmentID = ?',
            [req.params.id]
        );
        
        for (const pres of currentPrescriptions) {
            await connection.query(
                'UPDATE medicines SET StockQuantity = StockQuantity + ? WHERE MedicineID = ?',
                [pres.QuantityUsed, pres.MedicineID]
            );
        }
        
        // Delete old prescriptions
        await connection.query(
            'DELETE FROM treatment_medicine WHERE TreatmentID = ?',
            [req.params.id]
        );
        
        // Add new prescriptions
        if (Prescriptions && Prescriptions.length > 0) {
            for (const pres of Prescriptions) {
            await connection.query(
                'INSERT INTO treatment_medicine (TreatmentID, MedicineID, QuantityUsed) VALUES (?, ?, ?)',
                [req.params.id, pres.MedicineID, pres.QuantityUsed]
            );
                
                await connection.query(
                    'UPDATE medicines SET StockQuantity = StockQuantity - ? WHERE MedicineID = ?',
                    [pres.QuantityUsed, pres.MedicineID]
                );
            }
        }
        
        await connection.commit();
        res.json({ message: 'Treatment updated' });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

export default router;