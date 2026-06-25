import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get all veterinarians with appointment count
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT v.*, 
                   COUNT(a.AppointmentID) as appointment_count,
                   COUNT(CASE WHEN DATE(a.Date) = CURDATE() THEN 1 END) as today_appointments
            FROM veterinarians v
            LEFT JOIN appointments a ON v.VetID = a.VetID
            GROUP BY v.VetID
            ORDER BY v.VetID
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single veterinarian with all appointments
router.get('/:id', async (req, res) => {
    try {
        // Get vet info
        const [vetRows] = await pool.query(
            'SELECT * FROM veterinarians WHERE VetID = ?', 
            [req.params.id]
        );
        
        if (vetRows.length === 0) {
            return res.status(404).json({ error: 'Veterinarian not found' });
        }

        // Get all appointments for this vet
        const [appointments] = await pool.query(`
            SELECT 
                a.AppointmentID,
                DATE_FORMAT(a.Date, '%Y-%m-%d') as Date,
                a.Time,
                a.PetID,
                a.VetID,
                a.Status,
                a.Notes,
                p.Name as pet_name, 
                p.Type as pet_type, 
                p.Age as pet_age,
                o.Name as owner_name, 
                o.Phone as owner_phone, 
                p.Name as pet_name, p.Type as pet_type, p.Age as pet_age,
                o.Name as owner_name, o.Phone as owner_phone
            FROM appointments a
            JOIN pets p ON a.PetID = p.PetID
            JOIN owners o ON p.OwnerID = o.OwnerID
            WHERE a.VetID = ?
            ORDER BY a.Date DESC, a.Time DESC
        `, [req.params.id]);

        // Get treatments given by this vet
        const [treatments] = await pool.query(`
            SELECT t.*, a.Date as appointment_date, p.Name as pet_name
            FROM treatments t
            JOIN appointments a ON t.AppointmentID = a.AppointmentID
            JOIN pets p ON a.PetID = p.PetID
            WHERE a.VetID = ?
            ORDER BY t.TreatmentID DESC
        `, [req.params.id]);

        res.json({
            ...vetRows[0],
            appointments,
            treatments
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get appointments for specific vet (alternative endpoint)
router.get('/:id/appointments', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT a.*, 
                   p.Name as pet_name, p.Type as pet_type,
                   o.Name as owner_name
            FROM appointments a
            JOIN pets p ON a.PetID = p.PetID
            JOIN owners o ON p.OwnerID = o.OwnerID
            WHERE a.VetID = ?
            ORDER BY a.Date DESC, a.Time DESC
        `, [req.params.id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create veterinarian
router.post('/', async (req, res) => {
    const { Name, Qualification, Phone } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO veterinarians (Name, Qualification, Phone) VALUES (?, ?, ?)',
            [Name, Qualification, Phone]
        );
        res.json({ 
            VetID: result.insertId, 
            Name, 
            Qualification, 
            Phone 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update veterinarian
router.put('/:id', async (req, res) => {
    const { Name, Qualification, Phone } = req.body;
    try {
        await pool.query(
            'UPDATE veterinarians SET Name = ?, Qualification = ?, Phone = ? WHERE VetID = ?',
            [Name, Qualification, Phone, req.params.id]
        );
        res.json({ message: 'Veterinarian updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete veterinarian
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM veterinarians WHERE VetID = ?', [req.params.id]);
        res.json({ message: 'Veterinarian deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;