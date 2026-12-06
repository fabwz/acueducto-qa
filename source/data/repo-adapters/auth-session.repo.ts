import type { Database } from 'bun:sqlite'
import type { Role } from '@core/access-policy/access-policy.rules'
import type { SessionRepository, StoredSession } from '@app/auth-session/auth-session.ports'

interface Row {
  userId: number
  username: string
  role: Role
  clientId: number | null
  active: number
  createdAt: string
  lastActivityAt: string
  revokedAt: string | null
}

export class SqliteSessionRepository implements SessionRepository {
  constructor(private readonly db: Database) {}

  insert(idHash: string, userId: number, at: Date): void {
    this.db
      .query('INSERT INTO sessions (id_hash, user_id, created_at, last_activity_at) VALUES (?, ?, ?, ?)')
      .run(idHash, userId, at.toISOString(), at.toISOString())
  }

  find(idHash: string): StoredSession | null {
    const row = this.db
      .query<Row, [string]>(
        `SELECT u.id AS userId, u.username, u.role, u.client_id AS clientId, u.active,
                s.created_at AS createdAt, s.last_activity_at AS lastActivityAt, s.revoked_at AS revokedAt
         FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`,
      )
      .get(idHash)
    if (!row) return null
    const { userId, username, role, clientId } = row
    return {
      actor: { userId, username, role, clientId },
      userActive: row.active === 1,
      createdAt: new Date(row.createdAt),
      lastActivityAt: new Date(row.lastActivityAt),
      revokedAt: row.revokedAt ? new Date(row.revokedAt) : null,
    }
  }

  touch(idHash: string, at: Date): void {
    this.db.query('UPDATE sessions SET last_activity_at = ? WHERE id_hash = ?').run(at.toISOString(), idHash)
  }

  revoke(idHash: string, at: Date): void {
    this.db.query('UPDATE sessions SET revoked_at = ? WHERE id_hash = ?').run(at.toISOString(), idHash)
  }
}
