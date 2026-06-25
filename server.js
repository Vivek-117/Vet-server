import express from 'express';
import cors from 'cors';
import pool from './config/database.js';

import ownersRouter from './routes/owners.js';
import petsRouter from './routes/pets.js';
import appointmentsRouter from './routes/appointments.js';
import treatmentsRouter from './routes/treatments.js';
import vaccinationsRouter from './routes/vaccinations.js';
import billsRouter from './routes/bills.js';
import veterinariansRouter from './routes/veterinarians.js';
import medicinesRouter from './routes/medicines.js';

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use('/api/owners', ownersRouter);
app.use('/api/pets', petsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/treatments', treatmentsRouter);
app.use('/api/vaccinations', vaccinationsRouter);
app.use('/api/bills', billsRouter);
app.use('/api/veterinarians', veterinariansRouter);
app.use('/api/medicines', medicinesRouter);



app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE username = ? AND password = ?',
            [username, password]
        );
        if (rows.length > 0) {
            res.json({ success: true, user: rows[0] });
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


app.get('/api/test', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT 1 + 1 AS solution');
        res.json({ message: 'Database connected!', solution: rows[0].solution });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const [[stats]] = await pool.query(`
            SELECT 
                (SELECT COUNT(*) FROM owners) as total_owners,
                (SELECT COUNT(*) FROM pets) as total_pets,
                (SELECT COUNT(*) FROM appointments) as total_appointments,
                (SELECT COUNT(*) FROM appointments WHERE Date = CURDATE()) as today_appointments,
                (SELECT COUNT(*) FROM bills WHERE Status = 'Pending') as pending_bills,
                (SELECT COALESCE(SUM(Amount), 0) FROM bills) as total_revenue
        `);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
