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

Open `http://localhost:3000`. The backend serves the frontend automatically.

## Demo logins

- Driver: `D001 / 1234` (also `D002 / 4321`, `D003 / 2468`)
- Admin: `A001 / 9999`

## Views

- USSD simulator
- Passenger booking
- Driver status and GPS controls
- Admin dashboard and management

## API

- `GET /api/health`
- `GET /api/buses`
- `GET /api/buses/search?from=Kigali&to=Huye`
- `POST /api/tickets`
- `GET /api/tickets/:code`
- `POST /api/tickets/:code/pay`
- `POST /api/auth/login`
- `PATCH /api/buses/:id/status`
- `PATCH /api/buses/:id/gps`
- `/api/admin/*`

Set `JWT_SECRET` and `PORT` in `backend/.env` for deployment. Safe sample bus data is stored in `backend/seed-data.json`; it contains no user credentials.
The backend SQLite database is `backend/ububus.db`; initialize it from the seed data with:

```sh
cd backend
node database.mjs
```

Database initialization requires Node.js 22.5 or newer. Set `UBUBUS_DB_PATH` to change the database file location. The initializer creates the schema and seeds an empty database once; it does not overwrite existing database records.
