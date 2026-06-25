import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get all appointments with pet, owner, vet info + treatments count
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                a.AppointmentID,
                DATE_FORMAT(a.Date, '%Y-%m-%d') as Date,
                a.Time,
                a.Status,
                a.Notes,
                p.PetID,
                p.Name as pet_name,
                p.Type as pet_type,
                o.Name as owner_name,
                v.VetID,
                v.Name as vet_name,
                COUNT(t.TreatmentID) as treatment_count
            FROM appointments a
            JOIN pets p ON a.PetID = p.PetID
            JOIN owners o ON p.OwnerID = o.OwnerID
            JOIN veterinarians v ON a.VetID = v.VetID
            LEFT JOIN treatments t ON a.AppointmentID = t.AppointmentID
            GROUP BY a.AppointmentID
            ORDER BY a.Date DESC, a.Time DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single appointment with all treatments
router.get('/:id', async (req, res) => {
    try {
        // Get appointment details
        const [appointment] = await pool.query(`
            SELECT 
                a.*,
                DATE_FORMAT(a.Date, '%Y-%m-%d') as Date,
                p.Name as pet_name,
                p.Type as pet_type,
                o.Name as owner_name,
                v.Name as vet_name
            FROM appointments a
            JOIN pets p ON a.PetID = p.PetID
            JOIN owners o ON p.OwnerID = o.OwnerID
            JOIN veterinarians v ON a.VetID = v.VetID
            WHERE a.AppointmentID = ?
        `, [req.params.id]);

        // Get treatments for this appointment
        const [treatments] = await pool.query(`
            SELECT 
                t.*,
                GROUP_CONCAT(m.MedicineName, ' (', tm.QuantityUsed, ')' SEPARATOR ', ') as medicines
            FROM treatments t
            LEFT JOIN treatment_medicine tm ON t.TreatmentID = tm.TreatmentID
            LEFT JOIN medicines m ON tm.MedicineID = m.MedicineID
            WHERE t.AppointmentID = ?
            GROUP BY t.TreatmentID
        `, [req.params.id]);

        res.json({
            ...appointment[0],
            treatments
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create appointment
router.post('/', async (req, res) => {
    const { Date, Time, PetID, VetID, Notes } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO appointments (Date, Time, PetID, VetID, Notes, Status) VALUES (?, ?, ?, ?, ?, ?)',
            [Date, Time, PetID, VetID, Notes, 'Scheduled']
        );
        res.json({ 
            AppointmentID: result.insertId, 
            Date, 
            Time, 
            PetID, 
            VetID, 
            Status: 'Scheduled',
            treatment_count: 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update appointment status (e.g., after adding treatments)
router.put('/:id/status', async (req, res) => {
    const { Status } = req.body;
    try {
        await pool.query(
            'UPDATE appointments SET Status = ? WHERE AppointmentID = ?',
            [Status, req.params.id]
        );
        res.json({ message: 'Status updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Reschedule appointment - update date, time, and reset status to Scheduled
router.put('/:id/reschedule', async (req, res) => {
    const { Date, Time } = req.body;
    try {
        await pool.query(
            'UPDATE appointments SET Date = ?, Time = ?, Status = ? WHERE AppointmentID = ?',
            [Date, Time, 'Scheduled', req.params.id]
        );
        res.json({ 
            message: 'Appointment rescheduled successfully',
            AppointmentID: req.params.id,
            Date,
            Time,
            Status: 'Scheduled'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;