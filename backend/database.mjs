import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const { Pool } = pg;
const backendDirectory = dirname(fileURLToPath(import.meta.url));
const databasePath = resolve(process.env.UBUBUS_DB_PATH || join(backendDirectory, 'ububus.db'));
const seedPath = resolve(process.env.UBUBUS_SEED_PATH || join(backendDirectory, 'seed-data.json'));
const routeStops = {
  A: ['Kigali', 'Muhanga', 'Huye'],
  B: ['Kigali', 'Musanze', 'Rubavu'],
  C: ['Kigali', 'Muhanga', 'Rusizi'],
  D: ['Kigali', 'Rwamagana', 'Nyagatare'],
};

function createSqliteAdapter(database) {
  const query = async (sql, params = []) => {
    const statement = database.prepare(sql);
    if (/\bRETURNING\b/i.test(sql)) {
      const rows = statement.all(...params);
      return { rows, rowCount: rows.length, insertId: rows[0]?.id };
    }
    if (/^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql)) {
      const rows = statement.all(...params);
      return { rows, rowCount: rows.length };
    }

    const result = statement.run(...params);
    return {
      rows: [],
      rowCount: result.changes,
      insertId: result.lastInsertRowid,
    };
  };

  const adapter = {
    query,
    async transaction(callback) {
      database.exec('BEGIN IMMEDIATE');
      try {
        const result = await callback(adapter);
        database.exec('COMMIT');
        return result;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
    async close() {
      database.close();
    },
  };
  return adapter;
}

function createPostgresAdapter(pool) {
  const toPostgresPlaceholders = sql => {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  };
  const query = async (sql, params = []) => {
    const result = await pool.query(toPostgresPlaceholders(sql), params);
    return {
      rows: result.rows,
      rowCount: result.rowCount,
      insertId: result.rows[0]?.id,
    };
  };

  const adapter = {
    query,
    async transaction(callback) {
      const client = await pool.connect();
      const transaction = {
        query: async (sql, params = []) => {
          const result = await client.query(toPostgresPlaceholders(sql), params);
          return { rows: result.rows, rowCount: result.rowCount };
        },
      };

      try {
        await client.query('BEGIN');
        const result = await callback(transaction);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
  return adapter;
}

async function seedDatabase(database) {
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
  if (!Array.isArray(seed.buses) || !Array.isArray(seed.users) || !Array.isArray(seed.tickets)) {
    throw new Error(`Seed file must contain buses, users, and tickets arrays: ${seedPath}`);
  }

  await database.transaction(async transaction => {
    for (const [code, stops] of Object.entries(routeStops)) {
      await transaction.query(
        'INSERT INTO routes (code, name) VALUES (?, ?) ON CONFLICT DO NOTHING',
        [code, `Route ${code}`],
      );
      for (const [position, district] of stops.entries()) {
        await transaction.query(
          'INSERT INTO route_stops (route_code, position, district) VALUES (?, ?, ?) ON CONFLICT DO NOTHING',
          [code, position, district],
        );
      }
    }

    for (const bus of seed.buses) {
      await transaction.query(`
        INSERT INTO buses (
          id, plate, company, route_code, departure_time, price_per_stop, capacity,
          current_stop_index, progress, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT DO NOTHING
      `, [
        bus.id, bus.plate, bus.co, bus.r, bus.dep, bus.price, bus.seats, bus.i, bus.p, bus.st,
      ]);
    }

    for (const user of seed.users) {
      await transaction.query(`
        INSERT INTO users (id, name, role, phone, bus_id, pin_hash)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT DO NOTHING
      `, [user.id, user.n, user.ro, user.ph, user.bus ?? null, user.pinHash ?? null]);
    }

    for (const ticket of seed.tickets) {
      await transaction.query(`
        INSERT INTO tickets (
          code, passenger_name, passenger_phone, bus_id, from_district, to_district,
          pickup_location, dropoff_location, seat_number, fare, payment_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT DO NOTHING
      `, [
        ticket.code, ticket.n, ticket.ph, ticket.bus, ticket.f, ticket.t, ticket.pk,
        ticket.dp, ticket.seat, ticket.fare, ticket.paymentStatus ?? 'paid',
      ]);
    }

    await transaction.query(
      'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT DO NOTHING',
      ['nextBusId', String(seed.nextBusId ?? 1)],
    );
    await transaction.query(
      'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT DO NOTHING',
      ['nextTicketSequence', String(seed.nextTicketSequence ?? 1)],
    );
  });
}

async function openPostgresDatabase(connectionString) {
  const pool = new Pool({ connectionString, max: 5 });
  const database = createPostgresAdapter(pool);
  try {
    await database.query(readFileSync(join(backendDirectory, 'schema.postgres.sql'), 'utf8'));
    await database.query(
      'ALTER TABLE buses ADD COLUMN IF NOT EXISTS gps_accuracy DOUBLE PRECISION CHECK (gps_accuracy IS NULL OR gps_accuracy >= 0)',
    );

    const { rows } = await database.query(`
      SELECT
        (SELECT COUNT(*) FROM buses) AS buses,
        (SELECT COUNT(*) FROM users) AS users
    `);
    if (Number(rows[0].buses) === 0 && Number(rows[0].users) === 0) {
      await seedDatabase(database);
      await database.query(`
        SELECT setval(
          pg_get_serial_sequence('buses', 'id'),
          COALESCE((SELECT MAX(id) FROM buses), 1)
        )
      `);
    }
    return database;
  } catch (error) {
    await database.close();
    throw error;
  }
}

export async function openDatabase(path = databasePath) {
  if (process.env.DATABASE_URL && path === databasePath) {
    return openPostgresDatabase(process.env.DATABASE_URL);
  }

  mkdirSync(dirname(path), { recursive: true });
  const rawDatabase = new DatabaseSync(path);
  rawDatabase.exec('PRAGMA foreign_keys = ON');
  rawDatabase.exec(readFileSync(join(backendDirectory, 'schema.sql'), 'utf8'));
  const busColumns = rawDatabase.prepare('PRAGMA table_info(buses)').all();
  if (!busColumns.some(column => column.name === 'gps_accuracy')) {
    rawDatabase.exec('ALTER TABLE buses ADD COLUMN gps_accuracy REAL CHECK (gps_accuracy IS NULL OR gps_accuracy >= 0)');
  }

  const database = createSqliteAdapter(rawDatabase);
  const { rows } = await database.query(`
    SELECT
      (SELECT COUNT(*) FROM buses) AS buses,
      (SELECT COUNT(*) FROM users) AS users
  `);
  if (rows[0].buses === 0 && rows[0].users === 0) {
    await seedDatabase(database);
  }
  return database;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const database = await openDatabase();
  const { rows } = await database.query(`
    SELECT
      (SELECT COUNT(*) FROM buses) AS buses,
      (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM tickets) AS tickets
  `);
  console.log(`UbuBus database ready. Seeded records: ${rows[0].buses} buses, ${rows[0].users} users, ${rows[0].tickets} tickets`);
  await database.close();
}
