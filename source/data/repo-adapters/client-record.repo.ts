import type { Database } from 'bun:sqlite'
import type { Client, ClientRepository, Meter } from '@app/client-record/client-record.ports'

type Row = Omit<Client, 'active'> & { active: number }

const SELECT = `SELECT id, name, national_id AS nationalId, phone, email, address, latitude, longitude, active
  FROM clients`
const SELECT_METER = `SELECT id, code, client_id AS clientId, initial_reading AS initialReading FROM meters`

const toClient = (row: Row): Client => ({ ...row, active: row.active === 1 })

export class SqliteClientRepository implements ClientRepository {
  constructor(private readonly db: Database) {}

  findById(id: number): Client | null {
    const row = this.db.query<Row, [number]>(`${SELECT} WHERE id = ?`).get(id)
    return row ? toClient(row) : null
  }

  findByNationalId(nationalId: string): Client | null {
    const row = this.db.query<Row, [string]>(`${SELECT} WHERE national_id = ?`).get(nationalId)
    return row ? toClient(row) : null
  }

  search(term: string): Client[] {
    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`
    return this.db
      .query<Row, [string, string]>(
        `${SELECT} WHERE name LIKE ? ESCAPE '\\' OR national_id LIKE ? ESCAPE '\\' ORDER BY name LIMIT 50`,
      )
      .all(pattern, pattern)
      .map(toClient)
  }

  insert(client: Omit<Client, 'id' | 'active'>): number {
    const result = this.db
      .query(
        `INSERT INTO clients (name, national_id, phone, email, address, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(client.name, client.nationalId, client.phone, client.email, client.address, client.latitude, client.longitude)
    return Number(result.lastInsertRowid)
  }

  update(client: Client): void {
    this.db
      .query(
        `UPDATE clients SET name = ?, national_id = ?, phone = ?, email = ?, address = ?, latitude = ?,
         longitude = ?, active = ? WHERE id = ?`,
      )
      .run(
        client.name,
        client.nationalId,
        client.phone,
        client.email,
        client.address,
        client.latitude,
        client.longitude,
        client.active ? 1 : 0,
        client.id,
      )
  }

  insertMeter(code: string, clientId: number, initialReading: number): void {
    this.db.query('INSERT INTO meters (code, client_id, initial_reading) VALUES (?, ?, ?)').run(code, clientId, initialReading)
  }

  findMeter(code: string): Meter | null {
    return this.db.query<Meter, [string]>(`${SELECT_METER} WHERE code = ?`).get(code)
  }

  metersOf(clientId: number): Meter[] {
    return this.db.query<Meter, [number]>(`${SELECT_METER} WHERE client_id = ? ORDER BY id`).all(clientId)
  }
}
