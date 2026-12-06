import type { Database } from 'bun:sqlite'
import type { Payment, PaymentRepository } from '@app/bill-payment/bill-payment.ports'

export class SqlitePaymentRepository implements PaymentRepository {
  constructor(private readonly db: Database) {}

  referenceExists(reference: string): boolean {
    return this.db.query<{ id: number }, [string]>('SELECT id FROM payments WHERE reference = ?').get(reference) !== null
  }

  insert(payment: Parameters<PaymentRepository['insert']>[0]): number {
    const result = this.db
      .query(
        `INSERT INTO payments (invoice_id, amount, method, reference, recorded_by, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(payment.invoiceId, payment.amount, payment.method, payment.reference, payment.recordedBy, payment.recordedAt)
    return Number(result.lastInsertRowid)
  }

  listByClient(clientId: number): Payment[] {
    return this.db
      .query<Payment, [number]>(
        `SELECT p.id, p.invoice_id AS invoiceId, p.amount, p.method, p.reference, p.recorded_at AS recordedAt
         FROM payments p JOIN invoices i ON i.id = p.invoice_id
         JOIN readings r ON r.id = i.reading_id JOIN meters m ON m.id = r.meter_id
         WHERE m.client_id = ? ORDER BY p.recorded_at, p.id`,
      )
      .all(clientId)
  }
}
