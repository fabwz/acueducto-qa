import type { Database } from 'bun:sqlite'
import type { AuditChange, AuditEntry, AuditFilter, AuditRepository } from '@app/audit-record/audit-record.ports'

type Row = Omit<AuditEntry, 'oldValue' | 'newValue'> & { oldValue: string | null; newValue: string | null }

const toJson = (value?: object) => (value ? JSON.stringify(value) : null)
const fromJson = (value: string | null): unknown => (value ? JSON.parse(value) : null)

export class SqliteAuditRepository implements AuditRepository {
  constructor(private readonly db: Database) {}

  append(change: AuditChange, occurredAt: Date): void {
    this.db
      .query(
        `INSERT INTO audit_log (user_id, occurred_at, action, entity, record_id, old_value, new_value)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        change.userId,
        occurredAt.toISOString(),
        change.action,
        change.entity,
        change.recordId,
        toJson(change.oldValue),
        toJson(change.newValue),
      )
  }

  list({ entity, recordId }: AuditFilter): AuditEntry[] {
    return this.db
      .query<Row, [string | null, string | null, number | null, number | null]>(
        `SELECT a.id, a.user_id AS userId, u.username, a.occurred_at AS occurredAt, a.action, a.entity,
                a.record_id AS recordId, a.old_value AS oldValue, a.new_value AS newValue
         FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
         WHERE (? IS NULL OR a.entity = ?) AND (? IS NULL OR a.record_id = ?)
         ORDER BY a.id`,
      )
      .all(entity ?? null, entity ?? null, recordId ?? null, recordId ?? null)
      .map((row) => ({ ...row, oldValue: fromJson(row.oldValue), newValue: fromJson(row.newValue) }))
  }
}
