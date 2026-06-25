# Petcare Server

A Node.js + Express backend for a veterinary clinic management system. The server exposes REST APIs for owners, pets, appointments, treatments, vaccinations, bills, veterinarians, and medicines, and connects to a MySQL database.

## Features

- CRUD endpoints for owners, pets, appointments, treatments, vaccinations, bills, veterinarians, and medicines
- Authentication endpoint for login
- Dashboard statistics endpoint
- MySQL connection pooling with `mysql2`
- CORS enabled
- JSON request handling

## Requirements

- Node.js 18+ or compatible
- MySQL server

## Getting Started

1. Install dependencies

```bash
npm install
```

2. Configure MySQL connection

Edit `config/database.js` and update the database connection settings as needed:

```js
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'petcare_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});
```

3. Start the server

```bash
npm start
```

For development with automatic reload:

```bash
npm run dev
```

4. Open the API

The server listens on:

```
http://localhost:5000
```

## Available Endpoints

### Authentication

- `POST /api/login`
  - Request body: `{ username, password }`
  - Response: success or authentication error

### Health / Test

- `GET /api/test`
  - Checks database connectivity

### Dashboard

- `GET /api/dashboard/stats`
  - Returns counts for owners, pets, appointments, pending bills, and revenue

### Owners

- `GET /api/owners`
- `GET /api/owners/:id`
- `POST /api/owners`
- `PUT /api/owners/:id`
- `DELETE /api/owners/:id`

### Pets

- `GET /api/pets`
- `POST /api/pets`
- `DELETE /api/pets/:id`

### Appointments

- `GET /api/appointments`
- `GET /api/appointments/:id`
- `POST /api/appointments`
- `PUT /api/appointments/:id/status`
- `PUT /api/appointments/:id/reschedule`

### Treatments

- `GET /api/treatments`
- `GET /api/treatments/:id`
- `POST /api/treatments`
- `PUT /api/treatments/:id`

### Vaccinations

- `GET /api/vaccinations`
- `POST /api/vaccinations`

### Bills

- `GET /api/bills`
- `POST /api/bills`
- `PUT /api/bills/:id`
- `DELETE /api/bills/:id`

### Veterinarians

- `GET /api/veterinarians`
- `GET /api/veterinarians/:id`
- `GET /api/veterinarians/:id/appointments`
- `POST /api/veterinarians`
- `PUT /api/veterinarians/:id`
- `DELETE /api/veterinarians/:id`

### Medicines

- `GET /api/medicines`
- `GET /api/medicines/low-stock`
- `GET /api/medicines/:id/history`
- `POST /api/medicines`
- `PUT /api/medicines/:id`
- `PUT /api/medicines/:id/stock`
- `DELETE /api/medicines/:id`

## Notes

- The current database configuration uses `petcare_db` and a default `root` user with no password.
- Make sure the referenced tables exist in MySQL before starting the server.
- This repository uses ES modules (`type: "module"` in `package.json`).

## License

This project does not include a license file.
