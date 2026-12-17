import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import express from 'express';
import { openDatabase } from './database.mjs';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const frontendDirectory = join(backendDirectory, '..', 'frontend');
const routes = {
  A: ['Kigali', 'Muhanga', 'Huye'],
  B: ['Kigali', 'Musanze', 'Rubavu'],
  C: ['Kigali', 'Muhanga', 'Rusizi'],
  D: ['Kigali', 'Rwamagana', 'Nyagatare'],
};
const validStatuses = new Set(['running', 'idle', 'lunch', 'closed']);
const sessions = new Map();
const loginAttempts = new Map();
const sessionLifetime = 8 * 60 * 60 * 1000;

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function isUniqueConstraint(error) {
  return error?.errcode === 2067
    || error?.errcode === 1555
    || error?.code === 'SQLITE_CONSTRAINT_UNIQUE'
    || error?.code === 'SQLITE_CONSTRAINT_PRIMARYKEY';
}

function validatePhone(value) {
  return typeof value === 'string' && /^07\d{8}$/.test(value);
}

function requireText(value, label, maxLength = 100) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw httpError(400, `${label} is required and must be at most ${maxLength} characters`);
  }
  return value.trim();
}

function ticketFromRow(row) {
  return {
    code: row.code,
    n: row.passenger_name,
    ph: row.passenger_phone,
    bus: row.bus_id,
    f: row.from_district,
    t: row.to_district,
    pk: row.pickup_location,
    dp: row.dropoff_location,
    seat: row.seat_number,
    fare: row.fare,
    paid: row.payment_status === 'paid',
    createdAt: row.created_at,
  };
}

function makeDatabaseApi(database) {
  const busRows = database.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM tickets t
       WHERE t.bus_id = b.id AND t.payment_status != 'cancelled') AS sold
    FROM buses b
    ORDER BY b.id
  `);
  const ticketsForBus = database.prepare(`
    SELECT * FROM tickets WHERE bus_id = ? AND payment_status != 'cancelled'
    ORDER BY seat_number
  `);

  function busFromRow(row) {
    const gps = row.latitude === null || row.latitude === undefined
      ? null
      : { pos: [row.latitude, row.longitude], acc: row.gps_accuracy ?? 0 };
    return {
      id: row.id,
      plate: row.plate,
      co: row.company,
      r: row.route_code,
      dep: row.departure_time,
      price: row.price_per_stop,
      seats: row.capacity,
      i: row.current_stop_index,
      p: row.progress,
      st: row.status,
      gps,
      sold: row.sold,
      left: Math.max(0, row.capacity - row.sold),
    };
  }

  function listBuses() {
    return busRows.all().map(busFromRow);
  }

  function getBus(id) {
    const row = busRows.all().find(bus => bus.id === id);
    return row ? busFromRow(row) : null;
  }

  function listTickets(busId) {
    const rows = busId === undefined
      ? database.prepare('SELECT * FROM tickets ORDER BY created_at DESC').all()
      : ticketsForBus.all(busId);
    return rows.map(ticketFromRow);
  }

  function listUsers() {
    return database.prepare(`
      SELECT id, name, role, phone, bus_id FROM users ORDER BY role, id
    `).all().map(row => ({
      id: row.id,
      n: row.name,
      ro: row.role,
      ph: row.phone,
      bus: row.bus_id ?? undefined,
    }));
  }

  function issueSession(user) {
    const token = randomBytes(32).toString('base64url');
    sessions.set(token, {
      id: user.id,
      role: user.role,
      bus: user.bus_id ?? undefined,
      expiresAt: Date.now() + sessionLifetime,
    });
    return token;
  }

  function requireRole(role) {
    return (req, _res, next) => {
      const authorization = req.get('authorization') || '';
      const token = authorization.startsWith('Bearer ')
        ? authorization.slice('Bearer '.length)
        : '';
      const session = sessions.get(token);
      if (!session || session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return next(httpError(401, 'Please log in to continue'));
      }
      if (role && session.role !== role) {
        return next(httpError(403, 'You do not have permission to perform this action'));
      }
      req.user = session;
      return next();
    };
  }

  function checkDriverBus(req, bus) {
    if (req.user.bus !== bus.id) {
      throw httpError(403, 'You can only manage your assigned bus');
    }
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use((req, _res, next) => {
    req.body = req.body || {};
    next();
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'UbuBus API' }));

  app.get('/api/bootstrap', (_req, res) => {
    const needsAdmin = database.prepare(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'Admin'",
    ).get().count === 0;
    res.json({ buses: listBuses(), routes, needsAdmin });
  });

  app.get('/api/buses', (_req, res) => res.json(listBuses()));

  app.get('/api/buses/search', (req, res) => {
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    const results = listBuses().filter(bus => {
      const stops = routes[bus.r];
      return ['running', 'idle'].includes(bus.st)
        && bus.left > 0
        && bus.i <= stops.indexOf(from)
        && stops.indexOf(from) >= 0
        && stops.indexOf(to) > stops.indexOf(from);
    }).map(bus => ({
      ...bus,
      route: routes[bus.r],
      fare: bus.price * (routes[bus.r].indexOf(to) - routes[bus.r].indexOf(from)),
    }));
    res.json(results);
  });

  app.get('/api/setup/status', (_req, res) => {
    const count = database.prepare(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'Admin'",
    ).get().count;
    res.json({ needsAdmin: count === 0 });
  });

  app.post('/api/setup/admin', async (req, res) => {
    const name = requireText(req.body.name, 'Name');
    const phone = String(req.body.phone || '');
    const pin = String(req.body.pin || '');
    if (!validatePhone(phone)) throw httpError(400, 'Enter a valid Rwanda mobile number');
    if (!/^\d{4}$/.test(pin)) throw httpError(400, 'PIN must contain exactly 4 digits');

    const pinHash = await bcrypt.hash(pin, 10);
    database.exec('BEGIN IMMEDIATE');
    try {
      const exists = database.prepare(
        "SELECT 1 FROM users WHERE role = 'Admin' LIMIT 1",
      ).get();
      if (exists) throw httpError(409, 'An administrator account has already been created');
      database.prepare(`
        INSERT INTO users (id, name, role, phone, bus_id, pin_hash)
        VALUES ('A001', ?, 'Admin', ?, NULL, ?)
      `).run(name, phone, pinHash);
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      if (isUniqueConstraint(error)) {
        throw httpError(409, 'That phone number is already registered');
      }
      throw error;
    }

    const user = database.prepare('SELECT id, name, role, phone FROM users WHERE id = ?').get('A001');
    res.status(201).json({
      token: issueSession(user),
      user: { id: user.id, n: user.name, ro: user.role, ph: user.phone },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const id = String(req.body.id || '').trim().toUpperCase();
    const role = String(req.body.role || '');
    const pin = String(req.body.pin || '');
    const attemptKey = `${req.ip}:${id}`;
    const attempts = loginAttempts.get(attemptKey);
    if (attempts && attempts.blockedUntil > Date.now()) {
      throw httpError(429, 'Too many attempts. Try again in 30 seconds.');
    }
    if (!/^(Admin|Driver)$/.test(role) || !/^\d{4}$/.test(pin)) {
      throw httpError(401, 'Wrong ID or key pass');
    }
    const row = database.prepare('SELECT * FROM users WHERE id = ? AND role = ?').get(id, role);
    const valid = row && await bcrypt.compare(pin, row.pin_hash);
    if (!valid) {
      const recentFailures = attempts && Date.now() - attempts.startedAt < 30_000
        ? attempts.failures + 1
        : 1;
      loginAttempts.set(attemptKey, {
        failures: recentFailures,
        startedAt: attempts?.startedAt || Date.now(),
        blockedUntil: recentFailures >= 5 ? Date.now() + 30_000 : 0,
      });
      throw httpError(401, 'Wrong ID or key pass');
    }
    loginAttempts.delete(attemptKey);
    res.json({
      token: issueSession(row),
      user: {
        id: row.id,
        n: row.name,
        ro: row.role,
        ph: row.phone,
        bus: row.bus_id ?? undefined,
      },
    });
  });

  app.post('/api/tickets', (req, res) => {
    const busId = Number(req.body.busId);
    const name = requireText(req.body.name, 'Name');
    const phone = String(req.body.phone || '');
    const from = requireText(req.body.from, 'Departure district', 80);
    const to = requireText(req.body.to, 'Destination district', 80);
    const pickup = requireText(req.body.pickup, 'Pickup location', 120);
    const dropoff = requireText(req.body.dropoff, 'Drop-off location', 120);
    if (!validatePhone(phone)) throw httpError(400, 'Enter a valid Rwanda mobile number');

    database.exec('BEGIN IMMEDIATE');
    try {
      const row = database.prepare('SELECT * FROM buses WHERE id = ?').get(busId);
      if (!row) throw httpError(404, 'Bus not found');
      const stops = routes[row.route_code];
      const fromIndex = stops.indexOf(from);
      const toIndex = stops.indexOf(to);
      if (fromIndex < 0 || toIndex <= fromIndex) {
        throw httpError(400, 'The selected trip is not on this bus route');
      }
      if (!['running', 'idle'].includes(row.status) || row.current_stop_index > fromIndex) {
        throw httpError(409, 'This bus is no longer available for that trip');
      }

      const sold = database.prepare(`
        SELECT COUNT(*) AS count FROM tickets
        WHERE bus_id = ? AND payment_status != 'cancelled'
      `).get(busId).count;
      if (sold >= row.capacity) throw httpError(409, 'This bus is full');

      const code = `RB${randomBytes(12).toString('hex').toUpperCase()}`;
      const fare = row.price_per_stop * (toIndex - fromIndex);
      database.prepare(`
        INSERT INTO tickets (
          code, passenger_name, passenger_phone, bus_id, from_district, to_district,
          pickup_location, dropoff_location, seat_number, fare, payment_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `).run(code, name, phone, busId, from, to, pickup, dropoff, sold + 1, fare);
      const ticket = database.prepare('SELECT * FROM tickets WHERE code = ?').get(code);
      database.exec('COMMIT');
      res.status(201).json(ticketFromRow(ticket));
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  });

  app.post('/api/tickets/:code/pay', (req, res) => {
    const code = String(req.params.code).toUpperCase();
    const result = database.prepare(`
      UPDATE tickets SET payment_status = 'paid'
      WHERE code = ? AND payment_status = 'pending'
    `).run(code);
    const ticket = database.prepare('SELECT * FROM tickets WHERE code = ?').get(code);
    if (!ticket) throw httpError(404, 'Ticket not found');
    if (result.changes === 0 && ticket.payment_status !== 'paid') {
      throw httpError(409, 'Ticket cannot be paid');
    }
    res.json(ticketFromRow(ticket));
  });

  app.get('/api/tickets/:code', (req, res) => {
    const row = database.prepare('SELECT * FROM tickets WHERE code = ?').get(
      String(req.params.code).toUpperCase(),
    );
    if (!row) throw httpError(404, 'Ticket not found');
    res.json(ticketFromRow(row));
  });

  app.get('/api/admin/data', requireRole('Admin'), (_req, res) => {
    res.json({ buses: listBuses(), users: listUsers(), tickets: listTickets() });
  });

  app.get('/api/driver/data', requireRole('Driver'), (req, res) => {
    const bus = getBus(req.user.bus);
    res.json({
      bus,
      tickets: bus ? listTickets(bus.id) : [],
    });
  });

  app.patch('/api/buses/:id/status', requireRole('Driver'), (req, res) => {
    const id = Number(req.params.id);
    const bus = getBus(id);
    if (!bus) throw httpError(404, 'Bus not found');
    checkDriverBus(req, bus);
    if (!validStatuses.has(req.body.status)) throw httpError(400, 'Invalid bus status');
    database.prepare('UPDATE buses SET status = ? WHERE id = ?').run(req.body.status, id);
    res.json(getBus(id));
  });

  app.patch('/api/buses/:id/gps', requireRole('Driver'), (req, res) => {
    const id = Number(req.params.id);
    const bus = getBus(id);
    if (!bus) throw httpError(404, 'Bus not found');
    checkDriverBus(req, bus);

    const clear = req.body.clear === true;
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    if (!clear && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
      throw httpError(400, 'Valid latitude and longitude are required');
    }
    const currentStopIndex = req.body.currentStopIndex === undefined
      ? bus.i
      : Number(req.body.currentStopIndex);
    const progress = req.body.progress === undefined ? bus.p : Number(req.body.progress);
    if (!Number.isInteger(currentStopIndex) || currentStopIndex < 0
      || currentStopIndex >= routes[bus.r].length
      || !Number.isFinite(progress) || progress < 0 || progress > 1) {
      throw httpError(400, 'Invalid trip progress');
    }
    const accuracy = req.body.accuracy === undefined ? 0 : Number(req.body.accuracy);
    if (!Number.isFinite(accuracy) || accuracy < 0) {
      throw httpError(400, 'GPS accuracy must be a non-negative number');
    }
    if (req.body.status !== undefined && !validStatuses.has(req.body.status)) {
      throw httpError(400, 'Invalid bus status');
    }

    database.prepare(`
      UPDATE buses SET latitude = ?, longitude = ?, gps_accuracy = ?,
        current_stop_index = ?, progress = ?, status = COALESCE(?, status)
      WHERE id = ?
    `).run(
      clear ? null : latitude,
      clear ? null : longitude,
      clear ? null : accuracy,
      currentStopIndex,
      progress,
      req.body.status ?? null,
      id,
    );
    res.json(getBus(id));
  });

  app.post('/api/admin/buses', requireRole('Admin'), (req, res) => {
    const plate = requireText(req.body.plate, 'Plate', 20).toUpperCase();
    const company = requireText(req.body.company, 'Company', 80);
    const route = String(req.body.route || '');
    const departure = String(req.body.departure || '08:00');
    const price = Number(req.body.price ?? 2000);
    const seats = Number(req.body.seats ?? 30);
    if (!routes[route]) throw httpError(400, 'Select a valid route');
    if (!/^\d{2}:\d{2}$/.test(departure)) throw httpError(400, 'Enter a valid departure time');
    if (!Number.isInteger(price) || price < 0) throw httpError(400, 'Price must be a non-negative whole number');
    if (!Number.isInteger(seats) || seats < 1) throw httpError(400, 'Seat capacity must be at least one');
    const id = database.prepare(`
      INSERT INTO buses (plate, company, route_code, departure_time, price_per_stop, capacity)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(plate, company, route, departure, price, seats).lastInsertRowid;
    res.status(201).json(getBus(Number(id)));
  });

  app.patch('/api/admin/buses/:id', requireRole('Admin'), (req, res) => {
    const id = Number(req.params.id);
    const bus = getBus(id);
    if (!bus) throw httpError(404, 'Bus not found');
    const price = req.body.price === undefined ? bus.price : Number(req.body.price);
    const seats = req.body.seats === undefined ? bus.seats : Number(req.body.seats);
    if (!Number.isInteger(price) || price < 0) throw httpError(400, 'Price must be a non-negative whole number');
    if (!Number.isInteger(seats) || seats < bus.sold || seats < 1) {
      throw httpError(400, 'Seat capacity cannot be below seats already booked');
    }
    database.prepare(`
      UPDATE buses SET price_per_stop = ?, capacity = ? WHERE id = ?
    `).run(price, seats, id);
    res.json(getBus(id));
  });

  app.delete('/api/admin/buses/:id', requireRole('Admin'), (req, res) => {
    const id = Number(req.params.id);
    if (!getBus(id)) throw httpError(404, 'Bus not found');
    const assigned = database.prepare(
      "SELECT 1 FROM users WHERE role = 'Driver' AND bus_id = ? LIMIT 1",
    ).get(id);
    if (assigned) throw httpError(409, 'Reassign this bus’s driver before removing the bus');
    database.prepare('DELETE FROM buses WHERE id = ?').run(id);
    res.status(204).end();
  });

  app.post('/api/admin/users', requireRole('Admin'), async (req, res) => {
    const name = requireText(req.body.name, 'Name');
    const phone = String(req.body.phone || '');
    const role = String(req.body.role || '');
    const pin = String(req.body.pin || '');
    if (!validatePhone(phone)) throw httpError(400, 'Enter a valid Rwanda mobile number');
    if (!/^\d{4}$/.test(pin)) throw httpError(400, 'PIN must contain exactly 4 digits');
    if (!['Admin', 'Driver'].includes(role)) throw httpError(400, 'Select a valid staff role');
    const busId = role === 'Driver' ? Number(req.body.bus) : null;
    if (role === 'Driver' && !getBus(busId)) throw httpError(400, 'Select a valid bus');
    const prefix = role === 'Driver' ? 'D' : 'A';
    const existing = new Set(database.prepare(
      'SELECT id FROM users WHERE role = ?',
    ).all(role).map(row => row.id));
    let sequence = 1;
    while (existing.has(`${prefix}${String(sequence).padStart(3, '0')}`)) sequence += 1;
    const id = `${prefix}${String(sequence).padStart(3, '0')}`;
    const pinHash = await bcrypt.hash(pin, 10);
    database.prepare(`
      INSERT INTO users (id, name, role, phone, bus_id, pin_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, name, role, phone, busId, pinHash);
    res.status(201).json({ id, n: name, ro: role, ph: phone, bus: busId ?? undefined });
  });

  app.patch('/api/admin/users/:id', requireRole('Admin'), async (req, res) => {
    const id = String(req.params.id).toUpperCase();
    const user = database.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user || !['Admin', 'Driver'].includes(user.role)) throw httpError(404, 'Staff user not found');
    if (user.role === 'Driver' && req.body.bus !== undefined) {
      const busId = Number(req.body.bus);
      if (!getBus(busId)) throw httpError(400, 'Select a valid bus');
      database.prepare('UPDATE users SET bus_id = ? WHERE id = ?').run(busId, id);
    }
    if (req.body.pin !== undefined) {
      const pin = String(req.body.pin);
      if (!/^\d{4}$/.test(pin)) throw httpError(400, 'PIN must contain exactly 4 digits');
      const pinHash = await bcrypt.hash(pin, 10);
      database.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(pinHash, id);
    }
    const updated = database.prepare(
      'SELECT id, name, role, phone, bus_id FROM users WHERE id = ?',
    ).get(id);
    res.json({
      id: updated.id,
      n: updated.name,
      ro: updated.role,
      ph: updated.phone,
      bus: updated.bus_id ?? undefined,
    });
  });

  app.delete('/api/admin/users/:id', requireRole('Admin'), (req, res) => {
    const id = String(req.params.id).toUpperCase();
    if (id === req.user.id) throw httpError(409, 'You cannot remove your own account');
    const result = database.prepare(
      "DELETE FROM users WHERE id = ? AND role IN ('Admin', 'Driver')",
    ).run(id);
    if (!result.changes) throw httpError(404, 'Staff user not found');
    res.status(204).end();
  });

  app.use('/api', (_req, _res, next) => next(httpError(404, 'API endpoint not found')));
  app.use(express.static(frontendDirectory));
  app.use((error, _req, res, _next) => {
    if (isUniqueConstraint(error)) {
      return res.status(409).json({ error: 'That value is already in use' });
    }
    if (error.status >= 500 || !error.status) console.error(error);
    return res.status(error.status || 500).json({
      error: error.status ? error.message : 'Internal server error',
    });
  });
  return app;
}

function advanceTrips(database) {
  const buses = database.prepare(`
    SELECT id, route_code, current_stop_index, progress FROM buses
    WHERE status = 'running' AND latitude IS NULL
  `).all();
  const update = database.prepare(`
    UPDATE buses SET current_stop_index = ?, progress = ?, status = ? WHERE id = ?
  `);
  for (const bus of buses) {
    const stopCount = routes[bus.route_code].length;
    let index = bus.current_stop_index;
    let progress = bus.progress + 0.08;
    let status = 'running';
    if (progress >= 1) {
      index += 1;
      progress = 0;
      if (index >= stopCount - 1) {
        index = stopCount - 1;
        status = 'idle';
      }
    }
    update.run(index, progress, status, bus.id);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const database = openDatabase();
  const app = makeDatabaseApi(database);
  const port = Number(process.env.PORT || 3000);
  const timer = setInterval(() => {
    try {
      advanceTrips(database);
    } catch (error) {
      console.error('Unable to update bus trip progress:', error);
    }
  }, 2000);
  timer.unref();
  app.listen(port, () => {
    console.log(`UbuBus is running at http://localhost:${port}`);
  });
}

export { makeDatabaseApi };
