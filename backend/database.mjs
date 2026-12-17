import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const databasePath = resolve(process.env.UBUBUS_DB_PATH || join(backendDirectory, 'ububus.db'));
const seedPath = resolve(process.env.UBUBUS_SEED_PATH || join(backendDirectory, 'seed-data.json'));

const routeStops = {
  A: ['Kigali', 'Muhanga', 'Huye'],
  B: ['Kigali', 'Musanze', 'Rubavu'],
  C: ['Kigali', 'Muhanga', 'Rusizi'],
  D: ['Kigali', 'Rwamagana', 'Nyagatare'],
};

function seedDatabase(database) {
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
  if (!Array.isArray(seed.buses) || !Array.isArray(seed.users) || !Array.isArray(seed.tickets)) {
    throw new Error(`Seed file must contain buses, users, and tickets arrays: ${seedPath}`);
  }

  const insertRoute = database.prepare('INSERT OR IGNORE INTO routes (code, name) VALUES (?, ?)');
  const insertStop = database.prepare(
    'INSERT OR IGNORE INTO route_stops (route_code, position, district) VALUES (?, ?, ?)',
  );
  const insertBus = database.prepare(`
    INSERT INTO buses (
      id, plate, company, route_code, departure_time, price_per_stop, capacity,
      current_stop_index, progress, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertUser = database.prepare(`
    INSERT INTO users (id, name, role, phone, bus_id, pin_hash)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertTicket = database.prepare(`
    INSERT INTO tickets (
      code, passenger_name, passenger_phone, bus_id, from_district, to_district,
      pickup_location, dropoff_location, seat_number, fare, payment_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSetting = database.prepare(
    'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)',
  );

  database.exec('BEGIN IMMEDIATE');
  try {
    for (const [code, stops] of Object.entries(routeStops)) {
      insertRoute.run(code, `Route ${code}`);
      stops.forEach((district, position) => insertStop.run(code, position, district));
    }

    for (const bus of seed.buses) {
      insertBus.run(
        bus.id,
        bus.plate,
        bus.co,
        bus.r,
        bus.dep,
        bus.price,
        bus.seats,
        bus.i,
        bus.p,
        bus.st,
      );
    }

    for (const user of seed.users) {
      insertUser.run(
        user.id,
        user.n,
        user.ro,
        user.ph,
        user.bus ?? null,
        user.pinHash ?? null,
      );
    }

    for (const ticket of seed.tickets) {
      insertTicket.run(
        ticket.code,
        ticket.n,
        ticket.ph,
        ticket.bus,
        ticket.f,
        ticket.t,
        ticket.pk,
        ticket.dp,
        ticket.seat,
        ticket.fare,
        ticket.paymentStatus ?? 'paid',
      );
    }

    insertSetting.run('nextBusId', String(seed.nextBusId ?? 1));
    insertSetting.run('nextTicketSequence', String(seed.nextTicketSequence ?? 1));
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(path = databasePath) {
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(readFileSync(join(backendDirectory, 'schema.sql'), 'utf8'));
  const busColumns = database.prepare('PRAGMA table_info(buses)').all();
  if (!busColumns.some(column => column.name === 'gps_accuracy')) {
    database.exec('ALTER TABLE buses ADD COLUMN gps_accuracy REAL CHECK (gps_accuracy IS NULL OR gps_accuracy >= 0)');
  }

  const counts = database.prepare(`
    SELECT
      (SELECT COUNT(*) FROM buses) AS buses,
      (SELECT COUNT(*) FROM users) AS users
  `).get();
  if (counts.buses === 0 && counts.users === 0) {
    seedDatabase(database);
  }

  return database;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const database = openDatabase();
  const counts = database.prepare(`
    SELECT
      (SELECT COUNT(*) FROM buses) AS buses,
      (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM tickets) AS tickets
  `).get();
  console.log(`UbuBus SQLite database ready at ${databasePath}`);
  console.log(`Seeded records: ${counts.buses} buses, ${counts.users} users, ${counts.tickets} tickets`);
  database.close();
}
