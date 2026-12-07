import { describe, expect, it } from 'vitest'
import { ConflictError, UnauthorizedError } from '@core/error-handler/error-handler.errors'
import { argon2Hasher } from '@core/secret-hasher/secret-hasher'
import type { AuditChange, AuditRepository } from '@app/audit-record/audit-record.ports'
import { ManualClock } from '@utils/manual-clock'
import type { User, UserRepository } from './user-account.ports'
import { LOCK_MINUTES, MAX_FAILED_ATTEMPTS, validatePassword } from './user-account.rules'
import { UserAccountService } from './user-account.service'

class FakeUserRepository implements UserRepository {
  readonly rows: User[] = []

  insert(user: Pick<User, 'username' | 'passwordHash' | 'role' | 'clientId'>): number {
    const id = this.rows.length + 1
    this.rows.push({ ...user, id, active: true, failedAttempts: 0, lockedUntil: null })
    return id
  }

  update(user: User): void {
    const index = this.rows.findIndex((row) => row.id === user.id)
    this.rows[index] = user
  }

  findById(id: number): User | null {
    return this.rows.find((row) => row.id === id) ?? null
  }

  findByUsername(username: string): User | null {
    return this.rows.find((row) => row.username === username) ?? null
  }

  list(): User[] {
    return this.rows
  }

  count(): number {
    return this.rows.length
  }

  revokeSessions(): void {}
}

class FakeAuditRepository implements AuditRepository {
  readonly changes: AuditChange[] = []

  append(change: AuditChange): void {
    this.changes.push(change)
  }

  list() {
    return []
  }
}

function build() {
  const users = new FakeUserRepository()
  const clock = new ManualClock()
  const service = new UserAccountService(users, new FakeAuditRepository(), argon2Hasher, clock, (work) => work())
  return { users, clock, service }
}

describe('validatePassword', () => {
  it('PU-16 weak passwords are rejected', () => {
    // Arrange
    const weakPasswords = ['123456', 'password', 'agua2026']

    // Act
    const results = weakPasswords.map((password) => validatePassword(password, 'jmora'))

    // Assert
    for (const problems of results) {
      expect(problems).toContain('Password is too common')
    }
  })

  it('PU-17 minimum password length', () => {
    // Arrange
    const tooShort = 'Cielo-Azul1'
    const longEnough = 'Cielo-Azul12'

    // Act
    const shortProblems = validatePassword(tooShort, 'jmora')
    const longProblems = validatePassword(longEnough, 'jmora')

    // Assert
    expect(shortProblems).toHaveLength(1)
    expect(longProblems).toEqual([])
  })
})

describe('UserAccountService.create', () => {
  it('PU-18 password stored as an Argon2id hash', async () => {
    // Arrange
    const { users, service } = build()

    // Act
    await service.create({ username: 'jmora', password: 'Cielo-Azul-123', role: 'cashier' }, null)

    // Assert
    const stored = users.rows[0]!.passwordHash
    expect(stored).toMatch(/^\$argon2id\$/)
    expect(stored).not.toBe('Cielo-Azul-123')
  })

  it('PU-19 duplicate username', async () => {
    // Arrange
    const { users, service } = build()
    await service.create({ username: 'jmora', password: 'Cielo-Azul-123', role: 'cashier' }, null)

    // Act
    const duplicate = service.create({ username: 'jmora', password: 'Otra-Clave-456', role: 'cashier' }, null)

    // Assert
    await expect(duplicate).rejects.toBeInstanceOf(ConflictError)
    expect(users.rows).toHaveLength(1)
  })
})

describe('UserAccountService.authenticate', () => {
  it('PU-20 lock after failed attempts', async () => {
    // Arrange
    const { users, clock, service } = build()
    await service.create({ username: 'jmora', password: 'Cielo-Azul-123', role: 'cashier' }, null)

    // Act and Assert
    // Each attempt is awaited before the clock moves: authenticate reads the clock after its first await.
    for (let attempt = 0; attempt < MAX_FAILED_ATTEMPTS; attempt++) {
      await expect(service.authenticate('jmora', 'wrong-password-1')).rejects.toBeInstanceOf(UnauthorizedError)
    }
    expect(users.rows[0]!.lockedUntil).not.toBeNull()
    await expect(service.authenticate('jmora', 'Cielo-Azul-123')).rejects.toBeInstanceOf(UnauthorizedError)

    clock.advanceMinutes(LOCK_MINUTES - 1)
    await expect(service.authenticate('jmora', 'Cielo-Azul-123')).rejects.toBeInstanceOf(UnauthorizedError)

    clock.advanceMinutes(1)
    await expect(service.authenticate('jmora', 'Cielo-Azul-123')).resolves.toMatchObject({ username: 'jmora' })
  })
})
