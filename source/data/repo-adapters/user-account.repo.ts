import type { Database } from 'bun:sqlite'
import type { User, UserRepository } from '@app/user-account/user-account.ports'

type Row = Omit<User, 'active' | 'lockedUntil'> & { active: number; lockedUntil: string | null }

const SELECT = `SELECT id, username, password_hash AS passwordHash, role, client_id AS clientId,
  failed_attempts AS failedAttempts, locked_until AS lockedUntil, active FROM users`

const toUser = (row: Row): User => ({
  ...row,
  active: row.active === 1,
  lockedUntil: row.lockedUntil ? new Date(row.lockedUntil) : null,
})

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  findById(id: number): User | null {
    const row = this.db.query<Row, [number]>(`${SELECT} WHERE id = ?`).get(id)
    return row ? toUser(row) : null
  }

  findByUsername(username: string): User | null {
    const row = this.db.query<Row, [string]>(`${SELECT} WHERE username = ?`).get(username)
    return row ? toUser(row) : null
  }

  list(): User[] {
    return this.db.query<Row, []>(`${SELECT} ORDER BY id`).all().map(toUser)
  }

  count(): number {
    return this.db.query<{ total: number }, []>('SELECT count(*) AS total FROM users').get()!.total
  }

  insert(user: Pick<User, 'username' | 'passwordHash' | 'role' | 'clientId'>): number {
    const result = this.db
      .query('INSERT INTO users (username, password_hash, role, client_id) VALUES (?, ?, ?, ?)')
      .run(user.username, user.passwordHash, user.role, user.clientId)
    return Number(result.lastInsertRowid)
  }

  update(user: User): void {
    this.db
      .query(
        `UPDATE users SET username = ?, password_hash = ?, role = ?, client_id = ?,
         failed_attempts = ?, locked_until = ?, active = ? WHERE id = ?`,
      )
      .run(
        user.username,
        user.passwordHash,
        user.role,
        user.clientId,
        user.failedAttempts,
        user.lockedUntil?.toISOString() ?? null,
        user.active ? 1 : 0,
        user.id,
      )
  }

  revokeSessions(userId: number, at: Date): void {
    this.db
      .query('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .run(at.toISOString(), userId)
  }
}
