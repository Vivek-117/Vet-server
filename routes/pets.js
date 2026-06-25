import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT p.*, o.Name as owner_name,
                d.Breed as dog_breed, d.IsTrained,
                c.Breed as cat_breed, c.IsIndoor, c.FurLength,
                op.PetCategory, op.SpecialCareInstructions
            FROM pets p
            JOIN owners o ON p.OwnerID = o.OwnerID
            LEFT JOIN dogs d ON p.PetID = d.PetID AND p.Type = 'Dog'
            LEFT JOIN cats c ON p.PetID = c.PetID AND p.Type = 'Cat'
            LEFT JOIN other_pets op ON p.PetID = op.PetID AND p.Type = 'Other'
            ORDER BY p.PetID DESC
        `);
        
        const pets = rows.map(row => ({
            PetID: row.PetID,
            Name: row.Name,
            Age: row.Age,
            Gender: row.Gender,
            OwnerID: row.OwnerID,
            owner_name: row.owner_name,
            Type: row.Type,
            ...(row.Type === 'Dog' && {
                Breed: row.dog_breed,
                IsTrained: row.IsTrained
            }),
            ...(row.Type === 'Cat' && {
                Breed: row.cat_breed,
                IsIndoor: row.IsIndoor,
                FurLength: row.FurLength
            }),
            ...(row.Type === 'Other' && {
                PetCategory: row.PetCategory,
                SpecialCareInstructions: row.SpecialCareInstructions
            })
        }));
        
        res.json(pets);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const { Name, Age, Gender, OwnerID, Type, Breed, IsTrained, IsIndoor, FurLength, PetCategory, SpecialCareInstructions } = req.body;
    
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const [petResult] = await connection.query(
            'INSERT INTO pets (Name, Age, Gender, OwnerID, Type) VALUES (?, ?, ?, ?, ?)',
            [Name, Age, Gender, OwnerID, Type]
        );
        
        const petId = petResult.insertId;
        
        if (Type === 'Dog') {
            await connection.query(
                'INSERT INTO dogs (PetID, Breed, IsTrained) VALUES (?, ?, ?)',
                [petId, Breed, IsTrained || false]
            );
        } else if (Type === 'Cat') {
            await connection.query(
                'INSERT INTO cats (PetID, Breed, IsIndoor, FurLength) VALUES (?, ?, ?, ?)',
                [petId, Breed, IsIndoor || false, FurLength]
            );
        } else if (Type === 'Other') {
            await connection.query(
                'INSERT INTO other_pets (PetID, PetCategory, SpecialCareInstructions) VALUES (?, ?, ?)',
                [petId, PetCategory, SpecialCareInstructions]
            );
        }
        
        await connection.commit();
        res.json({ PetID: petId, Name, Age, Gender, OwnerID, Type });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM pets WHERE PetID = ?', [req.params.id]);
        res.json({ message: 'Pet deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;