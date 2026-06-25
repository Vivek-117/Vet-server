import mysql from 'mysql2/promise';

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',          
    password: '',          
    database: 'petcare_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(conn => {
        console.log('MySQL Connected successfully');
        conn.release();
    })
    .catch(err => {
        console.error('MySQL Connection failed:', err.message);
    });

export default pool;