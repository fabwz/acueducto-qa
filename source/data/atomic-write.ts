import type { Database } from 'bun:sqlite'
import type { AtomicWrite } from '@app/audit-record/audit-record.ports'

export const createAtomicWrite =
  (db: Database): AtomicWrite =>
  (work) =>
    db.transaction(work)()
