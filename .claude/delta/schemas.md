# schemas.md: modelo de datos

Documentos relacionados: [approach.md](approach.md) y [specifies.md](specifies.md).

## 1. Relaciones

```mermaid
erDiagram
  abonados ||--o| usuarios : "accede con"
  abonados ||--o{ medidores : tiene
  medidores ||--o{ lecturas : recibe
  lecturas ||--|| facturas : genera
  facturas ||--o{ pagos : recibe
  usuarios ||--o{ sesiones : abre
  usuarios ||--o{ lecturas : registra
  usuarios ||--o{ pagos : registra
  usuarios |o--o{ auditoria : origina
```

## 2. Esquema SQLite (`source/data/schema.sql`)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE abonados (
  id             INTEGER PRIMARY KEY,
  nombre         TEXT NOT NULL CHECK (length(nombre) BETWEEN 3 AND 80),
  cedula         TEXT NOT NULL UNIQUE CHECK (length(cedula) = 9),
  telefono       TEXT NOT NULL CHECK (length(telefono) = 8),
  correo         TEXT NOT NULL CHECK (length(correo) <= 100),
  direccion      TEXT NOT NULL CHECK (length(direccion) BETWEEN 10 AND 200),
  latitud        REAL NOT NULL CHECK (latitud BETWEEN 8.0 AND 11.3),
  longitud       REAL NOT NULL CHECK (longitud BETWEEN -86.0 AND -82.5),
  activo         INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1))
);

CREATE TABLE usuarios (
  id                INTEGER PRIMARY KEY,
  nombre_usuario    TEXT NOT NULL UNIQUE,
  password_hash     TEXT NOT NULL,
  rol               TEXT NOT NULL CHECK (rol IN ('administrador','cajero','lector','tecnico','junta','abonado')),
  abonado_id        INTEGER UNIQUE REFERENCES abonados(id),
  intentos_fallidos INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta   TEXT,
  activo            INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1)),
  CHECK ((rol = 'abonado') = (abonado_id IS NOT NULL))
);

CREATE TABLE sesiones (
  id_hash          TEXT PRIMARY KEY,
  usuario_id       INTEGER NOT NULL REFERENCES usuarios(id),
  creada_en        TEXT NOT NULL,
  ultima_actividad TEXT NOT NULL,
  revocada_en      TEXT
);

CREATE TABLE medidores (
  id              INTEGER PRIMARY KEY,
  codigo          TEXT NOT NULL UNIQUE CHECK (codigo GLOB 'AC-[0-9][0-9][0-9][0-9][0-9][0-9]'),
  abonado_id      INTEGER NOT NULL REFERENCES abonados(id),
  lectura_inicial INTEGER NOT NULL DEFAULT 0 CHECK (lectura_inicial >= 0)
);

CREATE TABLE lecturas (
  id             INTEGER PRIMARY KEY,
  id_cliente     TEXT NOT NULL UNIQUE,
  medidor_id     INTEGER NOT NULL REFERENCES medidores(id),
  periodo        TEXT NOT NULL CHECK (periodo GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  valor          INTEGER NOT NULL CHECK (valor >= 0),
  registrada_por INTEGER NOT NULL REFERENCES usuarios(id),
  registrada_en  TEXT NOT NULL,
  UNIQUE (medidor_id, periodo)
);

CREATE TABLE facturas (
  id               INTEGER PRIMARY KEY,
  lectura_id       INTEGER NOT NULL UNIQUE REFERENCES lecturas(id),
  consumo_m3       INTEGER NOT NULL CHECK (consumo_m3 >= 0),
  total            INTEGER NOT NULL CHECK (total >= 2500),
  saldo            INTEGER NOT NULL CHECK (saldo >= 0),
  recargo          INTEGER NOT NULL DEFAULT 0 CHECK (recargo >= 0),
  estado           TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','pagada')),
  emitida_en       TEXT NOT NULL,
  vence_en         TEXT NOT NULL
);

CREATE TABLE pagos (
  id             INTEGER PRIMARY KEY,
  factura_id     INTEGER NOT NULL REFERENCES facturas(id),
  monto          INTEGER NOT NULL CHECK (monto > 0),
  metodo         TEXT NOT NULL CHECK (metodo IN ('efectivo','transferencia')),
  referencia     TEXT UNIQUE,
  registrado_por INTEGER NOT NULL REFERENCES usuarios(id),
  registrado_en  TEXT NOT NULL,
  CHECK (metodo <> 'transferencia' OR referencia IS NOT NULL)
);

CREATE TABLE auditoria (
  id             INTEGER PRIMARY KEY,
  usuario_id     INTEGER REFERENCES usuarios(id),
  fecha          TEXT NOT NULL,
  accion         TEXT NOT NULL,
  entidad        TEXT NOT NULL,
  registro_id    INTEGER,
  valor_anterior TEXT,
  valor_nuevo    TEXT
);

CREATE TRIGGER auditoria_sin_update BEFORE UPDATE ON auditoria
BEGIN SELECT RAISE(ABORT, 'la auditoria no se modifica'); END;

CREATE TRIGGER auditoria_sin_delete BEFORE DELETE ON auditoria
BEGIN SELECT RAISE(ABORT, 'la auditoria no se borra'); END;
```

## 3. Convenciones

- Dinero en colones enteros. El recargo del 2 % se redondea al colón más cercano.
- Fechas en texto ISO 8601 UTC. Períodos con formato `AAAA-MM`.
- `id_cliente` es un UUID que genera el dispositivo: reenviar un lote no duplica (PI-05).
- En `sesiones` se guarda el hash del identificador, no el valor de la cookie.
- `sesiones`: vence con 15 minutos sin actividad u 8 horas desde su creación.
- La consulta de lectura anterior toma la última del medidor; si no hay, usa `lectura_inicial`.
- Lectura, factura y su auditoría se guardan en una sola transacción; igual pago, saldo y auditoría.
- El formato del nombre, del correo y la regla de contraseñas se validan en la lógica de cada slice (`source/app/`); la base solo respalda longitudes y rangos.

## 4. Tipos del dominio

```ts
type Rol = 'administrador' | 'cajero' | 'lector' | 'tecnico' | 'junta' | 'abonado'

interface Abonado {
  id: number; nombre: string; cedula: string; telefono: string; correo: string
  direccion: string; latitud: number; longitud: number; activo: boolean
}

interface Lectura { idCliente: string; medidor: string; periodo: string; valor: number }

interface Factura {
  id: number; consumoM3: number; total: number; saldo: number; recargo: number
  estado: 'pendiente' | 'pagada'; emitidaEn: Date; venceEn: Date
}

interface Pago {
  facturaId: number; monto: number
  metodo: 'efectivo' | 'transferencia'; referencia?: string
}
```

## 5. Tarifa (constante en `source/app/billing/billing.ts`)

```ts
const CARGO_BASE = 2500
const TRAMOS = [
  { hasta: 10, precio: 150 },
  { hasta: 30, precio: 250 },
  { hasta: Infinity, precio: 400 },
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

## 7. Datos semilla para pruebas

- Un usuario por rol.
- Abonados A y B, cada uno con usuario y medidor (A: `AC-000123`, lectura inicial 100).
- Facturas de ambos para PI-04 y PS-07.
- Una factura con saldo de ₡9 000 (31 m³ da ₡9 400, así que se siembra directo o con un pago previo de ₡400).
- Pago por transferencia con referencia `TR-1001`.

## 8. Fuera del modelo

Incidencias, mantenimientos, inventario, sectores y volumen inyectado (RF-11 a RF-16) pertenecen al sistema completo y no se crean en el prototipo.