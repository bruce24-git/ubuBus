import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { openDatabase } from '../database.mjs';
import { makeDatabaseApi } from '../server.mjs';

const database = await openDatabase(':memory:');
const server = makeDatabaseApi(database).listen(0);
await new Promise((resolve, reject) => {
  server.once('listening', resolve);
  server.once('error', reject);
});
const baseUrl = `http://127.0.0.1:${server.address().port}`;

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await database.close();
});

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
}

test('frontend API persists bookings and enforces staff roles', async () => {
  const bootstrap = await request('/api/bootstrap');
  assert.equal(bootstrap.data.needsAdmin, true);
  assert.equal(bootstrap.data.buses.length, 6);

  const createdAdmin = await request('/api/setup/admin', {
    method: 'POST',
    body: { name: 'Test Admin', phone: '0788111222', pin: '9999' },
  });
  assert.equal(createdAdmin.response.status, 201);
  assert.equal(createdAdmin.data.user.id, 'A001');

  const duplicateSetup = await request('/api/setup/admin', {
    method: 'POST',
    body: { name: 'Another Admin', phone: '0788111333', pin: '1111' },
  });
  assert.equal(duplicateSetup.response.status, 409);

  const adminLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { id: 'A001', role: 'Admin', pin: '9999' },
  });
  assert.equal(adminLogin.response.status, 200);
  const adminToken = adminLogin.data.token;

  const createdBus = await request('/api/admin/buses', {
    method: 'POST',
    token: adminToken,
    body: {
      plate: 'RAB 999Z',
      company: 'Test Bus',
      route: 'B',
      departure: '11:00',
      price: 1800,
      seats: 24,
    },
  });
  assert.equal(createdBus.response.status, 201);
  assert.equal(createdBus.data.id, 7);

  const createdDriver = await request('/api/admin/users', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Test Driver',
      phone: '0788222333',
      role: 'Driver',
      pin: '2468',
      bus: 2,
    },
  });
  assert.equal(createdDriver.response.status, 201);

  const duplicatePhone = await request('/api/admin/users', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Duplicate Driver',
      phone: '0788222333',
      role: 'Driver',
      pin: '1357',
      bus: 3,
    },
  });
  assert.equal(duplicatePhone.response.status, 409);

  const driverLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { id: createdDriver.data.id, role: 'Driver', pin: '2468' },
  });
  assert.equal(driverLogin.response.status, 200);
  const driverToken = driverLogin.data.token;

  const ticket = await request('/api/tickets', {
    method: 'POST',
    body: {
      busId: 2,
      name: 'Test Passenger',
      phone: '0788333444',
      from: 'Kigali',
      to: 'Huye',
      pickup: 'Kacyiru, Gasabo',
      dropoff: 'Ngoma, Huye',
    },
  });
  assert.equal(ticket.response.status, 201);
  assert.equal(ticket.data.fare, 4600);

  const paid = await request(`/api/tickets/${ticket.data.code}/pay`, { method: 'POST' });
  assert.equal(paid.data.paid, true);
  const persistedTicket = await request(`/api/tickets/${ticket.data.code}`);
  assert.equal(persistedTicket.data.seat, 1);
  assert.equal(persistedTicket.data.paid, true);

  const driverData = await request('/api/driver/data', { token: driverToken });
  assert.equal(driverData.data.bus.id, 2);
  assert.equal(driverData.data.tickets[0].code, ticket.data.code);

  const forbidden = await request('/api/buses/1/status', {
    method: 'PATCH',
    token: driverToken,
    body: { status: 'lunch' },
  });
  assert.equal(forbidden.response.status, 403);

  const status = await request('/api/buses/2/status', {
    method: 'PATCH',
    token: driverToken,
    body: { status: 'lunch' },
  });
  assert.equal(status.data.st, 'lunch');

  const gps = await request('/api/buses/2/gps', {
    method: 'PATCH',
    token: driverToken,
    body: {
      latitude: -1.9441,
      longitude: 30.0619,
      accuracy: 5,
      currentStopIndex: 0,
      progress: 0.1,
      status: 'running',
    },
  });
  assert.deepEqual(gps.data.gps, { pos: [-1.9441, 30.0619], acc: 5 });

  const adminData = await request('/api/admin/data', { token: adminToken });
  assert.equal(adminData.data.buses.find(bus => bus.id === 2).sold, 1);
  assert.equal(adminData.data.buses.some(bus => bus.id === 7), true);
  assert.equal(adminData.data.tickets.length, 1);
  assert.equal(adminData.data.users.some(user => 'pin_hash' in user), false);

  const frontend = await fetch(baseUrl);
  assert.equal(frontend.status, 200);
  assert.match(await frontend.text(), /UbuBus/);
});
