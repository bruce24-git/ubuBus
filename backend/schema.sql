CREATE TABLE IF NOT EXISTS routes (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS route_stops (
  route_code TEXT NOT NULL REFERENCES routes(code) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  district TEXT NOT NULL,
  PRIMARY KEY (route_code, position)
);

CREATE TABLE IF NOT EXISTS buses (
  id INTEGER PRIMARY KEY,
  plate TEXT NOT NULL UNIQUE,
  company TEXT NOT NULL,
  route_code TEXT NOT NULL REFERENCES routes(code),
  departure_time TEXT NOT NULL,
  price_per_stop INTEGER NOT NULL CHECK (price_per_stop >= 0),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  current_stop_index INTEGER NOT NULL DEFAULT 0 CHECK (current_stop_index >= 0),
  progress REAL NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 1),
  status TEXT NOT NULL DEFAULT 'idle'
    CHECK (status IN ('running', 'idle', 'lunch', 'closed')),
  latitude REAL,
  longitude REAL,
  gps_accuracy REAL CHECK (gps_accuracy IS NULL OR gps_accuracy >= 0),
  CHECK ((latitude IS NULL AND longitude IS NULL)
    OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Admin', 'Driver', 'Passenger')),
  phone TEXT NOT NULL UNIQUE,
  bus_id INTEGER REFERENCES buses(id) ON DELETE SET NULL,
  pin_hash TEXT,
  CHECK ((role = 'Driver' AND bus_id IS NOT NULL AND pin_hash IS NOT NULL)
    OR (role = 'Admin' AND pin_hash IS NOT NULL)
    OR role = 'Passenger')
);

CREATE TABLE IF NOT EXISTS tickets (
  code TEXT PRIMARY KEY,
  passenger_name TEXT NOT NULL,
  passenger_phone TEXT NOT NULL,
  bus_id INTEGER NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
  from_district TEXT NOT NULL,
  to_district TEXT NOT NULL,
  pickup_location TEXT NOT NULL,
  dropoff_location TEXT NOT NULL,
  seat_number INTEGER NOT NULL CHECK (seat_number > 0),
  fare INTEGER NOT NULL CHECK (fare >= 0),
  payment_status TEXT NOT NULL DEFAULT 'paid'
    CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS tickets_bus_id_idx ON tickets(bus_id);
CREATE INDEX IF NOT EXISTS tickets_passenger_phone_idx ON tickets(passenger_phone);
CREATE UNIQUE INDEX IF NOT EXISTS tickets_bus_seat_idx ON tickets(bus_id, seat_number);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
