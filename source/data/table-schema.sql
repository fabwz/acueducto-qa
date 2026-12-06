CREATE TABLE IF NOT EXISTS clients (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL CHECK (length(name) BETWEEN 3 AND 80),
  national_id TEXT NOT NULL UNIQUE CHECK (length(national_id) = 9),
  phone       TEXT NOT NULL CHECK (length(phone) = 8),
  email       TEXT NOT NULL CHECK (length(email) <= 100),
  address     TEXT NOT NULL CHECK (length(address) BETWEEN 10 AND 200),
  latitude    REAL NOT NULL CHECK (latitude BETWEEN 8.0 AND 11.3),
  longitude   REAL NOT NULL CHECK (longitude BETWEEN -86.0 AND -82.5),
  active      INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);

CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY,
  username        TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('administrator','cashier','reader','technician','board','client')),
  client_id       INTEGER UNIQUE REFERENCES clients(id),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until    TEXT,
  active          INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  CHECK ((role = 'client') = (client_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS sessions (
  id_hash          TEXT PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id),
  created_at       TEXT NOT NULL,
  last_activity_at TEXT NOT NULL,
  revoked_at       TEXT
);

CREATE TABLE IF NOT EXISTS meters (
  id              INTEGER PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE CHECK (code GLOB 'AC-[0-9][0-9][0-9][0-9][0-9][0-9]'),
  client_id       INTEGER NOT NULL REFERENCES clients(id),
  initial_reading INTEGER NOT NULL DEFAULT 0 CHECK (initial_reading >= 0)
);

CREATE TABLE IF NOT EXISTS readings (
  id          INTEGER PRIMARY KEY,
  capture_id  TEXT NOT NULL UNIQUE,
  meter_id    INTEGER NOT NULL REFERENCES meters(id),
  period      TEXT NOT NULL CHECK (period GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  value       INTEGER NOT NULL CHECK (value >= 0),
  recorded_by INTEGER NOT NULL REFERENCES users(id),
  recorded_at TEXT NOT NULL,
  UNIQUE (meter_id, period)
);

CREATE TABLE IF NOT EXISTS invoices (
  id             INTEGER PRIMARY KEY,
  reading_id     INTEGER NOT NULL UNIQUE REFERENCES readings(id),
  consumption_m3 INTEGER NOT NULL CHECK (consumption_m3 >= 0),
  total          INTEGER NOT NULL CHECK (total >= 2500),
  balance        INTEGER NOT NULL CHECK (balance >= 0),
  late_fee       INTEGER NOT NULL DEFAULT 0 CHECK (late_fee >= 0),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  issued_at      TEXT NOT NULL,
  due_at         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id          INTEGER PRIMARY KEY,
  invoice_id  INTEGER NOT NULL REFERENCES invoices(id),
  amount      INTEGER NOT NULL CHECK (amount > 0),
  method      TEXT NOT NULL CHECK (method IN ('cash','transfer')),
  reference   TEXT UNIQUE,
  recorded_by INTEGER NOT NULL REFERENCES users(id),
  recorded_at TEXT NOT NULL,
  CHECK (method <> 'transfer' OR reference IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id),
  occurred_at TEXT NOT NULL,
  action      TEXT NOT NULL,
  entity      TEXT NOT NULL,
  record_id   INTEGER,
  old_value   TEXT,
  new_value   TEXT
);

CREATE TRIGGER IF NOT EXISTS audit_log_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit log cannot be modified'); END;

CREATE TRIGGER IF NOT EXISTS audit_log_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit log cannot be deleted'); END;
