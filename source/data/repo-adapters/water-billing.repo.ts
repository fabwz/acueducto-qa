import type { Database } from 'bun:sqlite'
import type { Invoice, InvoiceRepository, NewInvoice } from '@app/water-billing/water-billing.ports'

type Row = Omit<Invoice, 'issuedAt' | 'dueAt'> & { issuedAt: string; dueAt: string }

const SELECT = `SELECT i.id, i.reading_id AS readingId, m.client_id AS clientId, m.code AS meterCode, r.period,
    i.consumption_m3 AS consumptionM3, i.total, i.balance, i.late_fee AS lateFee, i.status,
    i.issued_at AS issuedAt, i.due_at AS dueAt
  FROM invoices i JOIN readings r ON r.id = i.reading_id JOIN meters m ON m.id = r.meter_id`

const toInvoice = (row: Row): Invoice => ({ ...row, issuedAt: new Date(row.issuedAt), dueAt: new Date(row.dueAt) })

export class SqliteInvoiceRepository implements InvoiceRepository {
  constructor(private readonly db: Database) {}

  insert(invoice: NewInvoice): number {
    const result = this.db
      .query(
        `INSERT INTO invoices (reading_id, consumption_m3, total, balance, issued_at, due_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        invoice.readingId,
        invoice.consumptionM3,
        invoice.total,
        invoice.total,
        invoice.issuedAt.toISOString(),
        invoice.dueAt.toISOString(),
      )
    return Number(result.lastInsertRowid)
  }

  findById(id: number): Invoice | null {
    const row = this.db.query<Row, [number]>(`${SELECT} WHERE i.id = ?`).get(id)
    return row ? toInvoice(row) : null
  }

  findByReading(readingId: number): Invoice | null {
    const row = this.db.query<Row, [number]>(`${SELECT} WHERE i.reading_id = ?`).get(readingId)
    return row ? toInvoice(row) : null
  }

  listByClient(clientId: number): Invoice[] {
    return this.db.query<Row, [number]>(`${SELECT} WHERE m.client_id = ? ORDER BY r.period, i.id`).all(clientId).map(toInvoice)
  }

  saveBalance({ id, balance, lateFee, status }: Invoice): void {
    this.db.query('UPDATE invoices SET balance = ?, late_fee = ?, status = ? WHERE id = ?').run(balance, lateFee, status, id)
  }
}
