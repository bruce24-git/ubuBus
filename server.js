require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-demo-secret';
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

function seedData() {
  return {
    buses: [
      { id: 1, plate: 'RAE 101A', co: 'Volcano', r: 'A', dep: '07:00', price: 2500, seats: 30, i: 0, p: 0.3, st: 'running' },
      { id: 2, plate: 'RAF 220B', co: 'RITCO', r: 'A', dep: '09:30', price: 2300, seats: 30, i: 0, p: 0, st: 'idle' },
      { id: 3, plate: 'RAD 330C', co: 'Horizon', r: 'B', dep: '08:00', price: 2800, seats: 30, i: 0, p: 0.5, st: 'running' },
      { id: 4, plate: 'RAG 410D', co: 'Volcano', r: 'C', dep: '06:30', price: 3200, seats: 30, i: 1, p: 0.2, st: 'running' },
      { id: 5, plate: 'RAB 515E', co: 'Stella', r: 'D', dep: '10:00', price: 2600, seats: 30, i: 0, p: 0, st: 'idle' },
      { id: 6, plate: 'RAH 620F', co: 'Horizon', r: 'B', dep: '13:00', price: 2800, seats: 30, i: 0, p: 0, st: 'idle' }
    ],
    users: [
      { id: 'A001', n: 'Admin Uwase', ro: 'Admin', ph: '0788100100', pin: '9999' },
      { id: 'D001', n: 'Jean Mugabo', ro: 'Driver', ph: '0788200200', pin: '1234', bus: 1 },
      { id: 'D002', n: 'Claudine Uwera', ro: 'Driver', ph: '0788200201', pin: '4321', bus: 3 },
      { id: 'D003', n: 'Samuel Habimana', ro: 'Driver', ph: '0788200202', pin: '2468', bus: 4 }
    ],
    tickets: [],
    nextBusId: 7,
    nextTicketSequence: 1
  };
}

function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    const seed = seedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

let db = loadDb();
function saveDb() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }

const ROUTES = { A: ['Kigali', 'Muhanga', 'Huye'], B: ['Kigali', 'Musanze', 'Rubavu'], C: ['Kigali', 'Muhanga', 'Rusizi'], D: ['Kigali', 'Rwamagana', 'Nyagatare'] };
const sold = busId => db.tickets.filter(ticket => ticket.bus === busId).length;
const left = bus => bus.seats - sold(bus.id);
const routeFor = bus => ROUTES[bus.r];
const fare = (bus, from, to) => {
  const route = routeFor(bus);
  const fromIndex = route.indexOf(from);
  const toIndex = route.indexOf(to);
  if (fromIndex < 0 || toIndex <= fromIndex) throw Object.assign(new Error('Invalid route'), { status: 400 });
  return bus.price * (toIndex - fromIndex);
};

async function hashPins() {
  let changed = false;
  for (const user of db.users) {
    if (/^\d{4}$/.test(user.pin)) {
      user.pinHash = await bcrypt.hash(user.pin, 10);
      delete user.pin;
      changed = true;
    }
  }
  if (changed) saveDb();
}
hashPins();

function auth(requiredRole) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (requiredRole && payload.role !== requiredRole) return res.status(403).json({ error: 'Forbidden' });
      req.user = payload;
      next();
    } catch (_) {
      res.status(401).json({ error: 'Invalid or expired session' });
    }
  };
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'UbuBus API' }));
app.get('/api/bootstrap', (_req, res) => {
  res.json({ buses: db.buses, routes: ROUTES, tickets: db.tickets.map(({ pin, ...ticket }) => ticket) });
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const id = String(req.body.id || '').trim().toUpperCase();
    const pin = String(req.body.pin || '').trim();
    const role = String(req.body.role || '').trim();
    const user = db.users.find(item => item.id === id && item.ro === role);
    if (!user || !/^\d{4}$/.test(pin) || !(await bcrypt.compare(pin, user.pinHash))) {
      return res.status(401).json({ error: 'Wrong ID or key pass' });
    }
    const token = jwt.sign({ sub: user.id, role: user.ro, bus: user.bus }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: { id: user.id, n: user.n, role: user.ro, bus: user.bus } });
  } catch (error) { next(error); }
});

app.get('/api/buses', (_req, res) => {
  res.json(db.buses.map(bus => ({ ...bus, left: left(bus), route: routeFor(bus) })));
});

app.get('/api/buses/search', (req, res, next) => {
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();
  try {
    const buses = db.buses
      .filter(bus => ['running', 'idle'].includes(bus.st))
      .filter(bus => left(bus) > 0)
      .filter(bus => {
        const route = routeFor(bus);
        return route.indexOf(from) >= 0 && route.indexOf(to) > route.indexOf(from);
      })
      .map(bus => ({ ...bus, route: routeFor(bus), left: left(bus), fare: fare(bus, from, to) }));
    res.json(buses);
  } catch (error) { next(error); }
});

app.post('/api/tickets', (req, res, next) => {
  try {
    const { busId, name, phone, from, to, pickup, dropoff } = req.body;
    const bus = db.buses.find(item => item.id === Number(busId));
    if (!bus) throw Object.assign(new Error('Bus not found'), { status: 404 });
    if (!/^07\d{8}$/.test(String(phone || ''))) throw Object.assign(new Error('Enter a valid Rwanda mobile number'), { status: 400 });
    if (!name || !pickup || !dropoff) throw Object.assign(new Error('Name and pickup/drop-off are required'), { status: 400 });
    if (!['running', 'idle'].includes(bus.st) || left(bus) <= 0) throw Object.assign(new Error('Bus is not available for booking'), { status: 409 });
    const amount = fare(bus, from, to);
    const code = 'RB' + db.nextTicketSequence.toString().padStart(5, '0') + String(bus.id);
    db.nextTicketSequence += 1;
    const ticket = { code, n: name.trim(), ph: phone, bus: bus.id, f: from, t: to, pk: pickup, dp: dropoff, seat: sold(bus.id) + 1, fare: amount, paid: false, createdAt: new Date().toISOString() };
    db.tickets.push(ticket);
    saveDb();
    res.status(201).json(ticket);
  } catch (error) { next(error); }
});

app.post('/api/tickets/:code/pay', (req, res, next) => {
  try {
    const ticket = db.tickets.find(item => item.code.toUpperCase() === String(req.params.code).toUpperCase());
    if (!ticket) throw Object.assign(new Error('Ticket not found'), { status: 404 });
    ticket.paid = true;
    ticket.paidAt = new Date().toISOString();
    saveDb();
    res.json(ticket);
  } catch (error) { next(error); }
});

app.get('/api/tickets/:code', (req, res) => {
  const ticket = db.tickets.find(item => item.code.toUpperCase() === String(req.params.code).toUpperCase());
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  res.json(ticket);
});

app.patch('/api/buses/:id/status', auth('Driver'), (req, res, next) => {
  try {
    const bus = db.buses.find(item => item.id === Number(req.params.id));
    if (!bus) throw Object.assign(new Error('Bus not found'), { status: 404 });
    if (req.user.bus !== bus.id) throw Object.assign(new Error('You can only control your assigned bus'), { status: 403 });
    if (!['running', 'lunch', 'closed', 'idle'].includes(req.body.status)) throw Object.assign(new Error('Invalid bus status'), { status: 400 });
    bus.st = req.body.status;
    saveDb();
    res.json(bus);
  } catch (error) { next(error); }
});

app.patch('/api/buses/:id/gps', auth('Driver'), (req, res, next) => {
  try {
    const bus = db.buses.find(item => item.id === Number(req.params.id));
    if (!bus) throw Object.assign(new Error('Bus not found'), { status: 404 });
    if (req.user.bus !== bus.id) throw Object.assign(new Error('You can only update your assigned bus'), { status: 403 });
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw Object.assign(new Error('Valid latitude and longitude are required'), { status: 400 });
    bus.gps = { latitude, longitude, accuracy: Number(req.body.accuracy || 0), updatedAt: new Date().toISOString() };
    saveDb();
    res.json(bus);
  } catch (error) { next(error); }
});

app.patch('/api/admin/buses/:id', auth('Admin'), (req, res, next) => {
  try {
    const bus = db.buses.find(item => item.id === Number(req.params.id));
    if (!bus) throw Object.assign(new Error('Bus not found'), { status: 404 });
    if (req.body.price !== undefined) bus.price = Math.max(0, Number(req.body.price));
    if (req.body.seats !== undefined) bus.seats = Math.max(sold(bus.id), Number(req.body.seats));
    saveDb();
    res.json(bus);
  } catch (error) { next(error); }
});

app.delete('/api/admin/buses/:id', auth('Admin'), (req, res) => {
  db.buses = db.buses.filter(bus => bus.id !== Number(req.params.id));
  db.tickets = db.tickets.filter(ticket => ticket.bus !== Number(req.params.id));
  saveDb();
  res.status(204).end();
});

app.post('/api/admin/buses', auth('Admin'), (req, res, next) => {
  try {
    const { plate, company, route, departure, price, seats } = req.body;
    if (!plate || !company || !ROUTES[route]) throw Object.assign(new Error('Plate, company and route are required'), { status: 400 });
    const bus = { id: db.nextBusId++, plate, co: company, r: route, dep: departure || '08:00', price: Number(price) || 2000, seats: Number(seats) || 30, i: 0, p: 0, st: 'idle' };
    db.buses.push(bus);
    saveDb();
    res.status(201).json(bus);
  } catch (error) { next(error); }
});

app.post('/api/admin/users', auth('Admin'), async (req, res, next) => {
  try {
    const { id, name, phone, role, pin, bus } = req.body;
    if (!name || !/^\d{4}$/.test(String(pin || '')) || !['Driver', 'Admin'].includes(role)) throw Object.assign(new Error('Name, role and a 4-digit PIN are required'), { status: 400 });
    const prefix = role === 'Driver' ? 'D' : 'A';
    const staffId = String(id || '').trim().toUpperCase() || prefix + String(db.users.filter(user => user.ro === role).length + 1).padStart(3, '0');
    if (db.users.some(user => user.id === staffId)) throw Object.assign(new Error('Staff ID already exists'), { status: 409 });
    const user = { id: staffId, n: name, ph: phone || '', ro: role, pinHash: await bcrypt.hash(String(pin), 10) };
    if (role === 'Driver') user.bus = Number(bus);
    db.users.push(user);
    saveDb();
    res.status(201).json({ id: user.id, n: user.n, ro: user.ro, bus: user.bus });
  } catch (error) { next(error); }
});

app.delete('/api/admin/users/:id', auth('Admin'), (req, res) => {
  if (req.params.id === req.user.sub) return res.status(409).json({ error: 'Cannot remove your own account' });
  db.users = db.users.filter(user => user.id !== String(req.params.id).toUpperCase());
  saveDb();
  res.status(204).end();
});

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({ error: error.message || 'Internal server error' });
});

app.listen(PORT, () => console.log(`UbuBus backend running at http://localhost:${PORT}`));
