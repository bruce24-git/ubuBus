# UbuBus - Rwanda Bus Ticketing (demo)

## Project structure

```text
frontend/  Static browser application (HTML, CSS, JavaScript)
backend/   Node.js/Express REST API and demo database
```

## Run

```sh
cd backend
npm install
npm start
```

Open `http://localhost:3000`. Express serves the frontend and the API from the same origin. On a new database, use the Admin tab to create the first administrator; then create driver accounts from the admin dashboard. Demo PINs are not hard-coded into the seed data.

## Views

- USSD simulator
- Passenger booking
- Driver status and GPS controls
- Admin dashboard and management

## API

- `GET /api/health`
- `GET /api/bootstrap`
- `GET /api/buses`
- `GET /api/buses/search?from=Kigali&to=Huye`
- `POST /api/tickets`
- `GET /api/tickets/:code`
- `POST /api/tickets/:code/pay`
- `POST /api/auth/login`
- `POST /api/setup/admin` (only before an admin exists)
- `PATCH /api/buses/:id/status`
- `PATCH /api/buses/:id/gps`
- `GET /api/driver/data` (authenticated driver)
- `/api/admin/*` (authenticated admin)

Ticket payment is simulated; connect a payment provider before accepting real payments. API sessions are in-memory and expire after eight hours. Set `PORT` in `backend/.env` if needed. Safe sample bus data is stored in `backend/seed-data.json`; it contains no user credentials.

By default, the backend uses SQLite at `backend/ububus.db`. If `DATABASE_URL` is set, it connects to PostgreSQL instead and creates the schema automatically. Keep database connection strings in environment variables; never commit them.

To initialize the local SQLite database without starting the web server:

```sh
cd backend
npm run db:init
```

Database initialization requires Node.js 22.5 or newer. Set `UBUBUS_DB_PATH` to change the local SQLite file location. The initializer creates the schema and seeds an empty database once; it does not overwrite existing database records.

For Render, create a Web Service from this repository with root directory `backend`, build command `npm install`, and start command `npm start`. Add `DATABASE_URL` using the PostgreSQL database's internal connection string. A Free Render Postgres database expires after 30 days; use a paid database for long-term data.
