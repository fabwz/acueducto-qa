# schemas.md: modelo de datos

Documentos relacionados: [approach.md](approach.md) y [specifies.md](specifies.md).

## 1. Relaciones

```mermaid
erDiagram
  clients ||--o| users : "accede con"
  clients ||--o{ meters : tiene
  meters ||--o{ readings : recibe
  readings ||--|| invoices : genera
  invoices ||--o{ payments : recibe
  users ||--o{ sessions : abre
  users ||--o{ readings : registra
  users ||--o{ payments : registra
  users |o--o{ audit_log : origina
```

## 2. Esquema SQLite (`source/data/table-schema.sql`)

```sql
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
```

## 3. Convenciones

- Dinero en colones enteros. El recargo del 2 % se redondea al colón más cercano.
- Fechas en texto ISO 8601 UTC. Períodos con formato `AAAA-MM`.
- `capture_id` es un UUID que genera el dispositivo: reenviar un lote no duplica (PI-05).
- En `sessions` se guarda el hash del identificador, no el valor de la cookie.
- `sessions`: vence con 15 minutos sin actividad u 8 horas desde su creación.
- La lectura anterior es la del último período del medidor; si no hay, `initial_reading`.
- Lectura, factura y su auditoría se guardan en una sola transacción; igual pago, saldo y auditoría.
- El formato del nombre, del correo y la regla de contraseñas se validan en `*.rules.ts`; la base solo respalda longitudes y rangos.

## 4. Tipos del dominio

Los tipos viven en cada slice: `Role` y `Actor` en `access-policy.rules.ts`, `ClientData` en `client-record.rules.ts`, `Client` y `Meter` en `client-record.ports.ts`, `Reading` en `meter-reading.ports.ts`, `Invoice` en `water-billing.ports.ts`, `Payment` en `bill-payment.ports.ts` y `User` en `user-account.ports.ts`.

## 5. Tarifa (constante en `source/app/water-billing/water-billing.rules.ts`)

```ts
const BASE_CHARGE = 2500
const TIERS = [
  { upTo: 10, price: 150 },
  { upTo: 30, price: 250 },
  { upTo: Number.POSITIVE_INFINITY, price: 400 },
]
```

| Consumo | Total |
|---|---|
| 0 m³ | ₡2 500 |
| 10 m³ | ₡4 000 |
| 11 m³ | ₡4 250 |
| 25 m³ | ₡7 750 |
| 31 m³ | ₡9 400 |

## 6. Permisos (RN-14)

Roles en el código: `administrator`, `cashier`, `reader`, `technician`, `board`, `client`.

| Acción | Admin | Cajero | Lector | Técnico | Junta | Abonado |
|---|---|---|---|---|---|---|
| Gestionar usuarios y roles | ✔ | | | | | |
| Crear y editar abonados | ✔ | | | | | |
| Consultar abonados y facturas | ✔ | ✔ | | | | Solo lo propio |
| Registrar lecturas | | | ✔ | | | |
| Registrar pagos | | ✔ | | | | |
| Incidencias, mantenimiento, inventario | | | | ✔ | | |
| Ver reportes | | | | | ✔ | |
| Ver auditoría | ✔ | | | | | |

## 7. Datos semilla para pruebas (`testing/utils/seed-records.ts`)

- Un usuario por rol: `admin`, `cashier`, `reader`, `technician`, `board`, y los abonados `mrojas` (A) y `cvega` (B).
- Abonados A y B con medidor (A: `AC-000123`, lectura inicial 100; B: `AC-000456`, lectura inicial 0).
- Las facturas y pagos los siembra cada prueba con `seedInvoice` o SQL directo; así PI-01 parte de la lectura 100.

## 8. Fuera del modelo

Incidencias, mantenimientos, inventario, sectores y volumen inyectado (RF-11 a RF-16) pertenecen al sistema completo y no se crean en el prototipo.