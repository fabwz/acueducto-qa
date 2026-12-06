/** Runs the work in one transaction, so a change and its audit entry are saved together. */
export type AtomicWrite = <T>(work: () => T) => T

export interface AuditChange {
  userId: number | null
  action: 'create' | 'update' | 'account_locked'
  entity: 'client' | 'reading' | 'invoice' | 'payment' | 'user'
  recordId: number
  oldValue?: object
  newValue?: object
}

export interface AuditEntry {
  id: number
  userId: number | null
  username: string | null
  occurredAt: string
  action: string
  entity: string
  recordId: number
  oldValue: unknown
  newValue: unknown
}

export interface AuditFilter {
  entity?: string
  recordId?: number
}

export interface AuditRepository {
  append(change: AuditChange, occurredAt: Date): void
  list(filter: AuditFilter): AuditEntry[]
}
