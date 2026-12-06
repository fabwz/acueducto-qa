import type { Database } from 'bun:sqlite'
import { uuidv7 } from 'uuidv7'
import { argon2Hasher } from '@core/secret-hasher/secret-hasher'

export const PASSWORD = 'Valid-Passphrase-2026'

// Argon2id is slow on purpose, so every seeded user shares one hash.
let passwordHash: Promise<string> | undefined

const insert = (db: Database, sql: string, ...values: (string | number | null)[]) =>
  Number(db.query(sql).run(...values).lastInsertRowid)

export async function seedRecords(db: Database) {
  const hash = await (passwordHash ??= argon2Hasher.hash(PASSWORD))
  const client = (name: string, nationalId: string, meter: string, initial: number) => {
    const id = insert(
      db,
      `INSERT INTO clients (name, national_id, phone, email, address, latitude, longitude)
       VALUES (?, ?, '88887777', 'client@example.com', '200 m north of the central school', 10.32, -84.43)`,
      name,
      nationalId,
    )
    insert(db, 'INSERT INTO meters (code, client_id, initial_reading) VALUES (?, ?, ?)', meter, id, initial)
    return id
  }
  const user = (username: string, role: string, clientId: number | null = null) =>
    insert(db, 'INSERT INTO users (username, password_hash, role, client_id) VALUES (?, ?, ?, ?)', username, hash, role, clientId)

  const a = client('Maria Rojas Solis', '204560789', 'AC-000123', 100)
  const b = client('Carlos Mora Vega', '109870654', 'AC-000456', 0)

  return {
    clients: { a, b },
    users: {
      admin: user('admin', 'administrator'),
      cashier: user('cashier', 'cashier'),
      reader: user('reader', 'reader'),
      technician: user('technician', 'technician'),
      board: user('board', 'board'),
      clientA: user('mrojas', 'client', a),
      clientB: user('cvega', 'client', b),
    },
  }
}

export interface SeedInvoice {
  meter: string
  period: string
  value: number
  consumption: number
  total: number
  balance?: number
  recordedBy: number
}

export function seedInvoice(db: Database, invoice: SeedInvoice): number {
  const meter = db.query<{ id: number }, [string]>('SELECT id FROM meters WHERE code = ?').get(invoice.meter)!
  const issuedAt = '2026-12-01T12:00:00.000Z'
  const readingId = insert(
    db,
    'INSERT INTO readings (capture_id, meter_id, period, value, recorded_by, recorded_at) VALUES (?, ?, ?, ?, ?, ?)',
    uuidv7(),
    meter.id,
    invoice.period,
    invoice.value,
    invoice.recordedBy,
    issuedAt,
  )
  return insert(
    db,
    `INSERT INTO invoices (reading_id, consumption_m3, total, balance, issued_at, due_at)
     VALUES (?, ?, ?, ?, ?, '2026-12-16T12:00:00.000Z')`,
    readingId,
    invoice.consumption,
    invoice.total,
    invoice.balance ?? invoice.total,
    issuedAt,
  )
}
