import type { Database } from 'bun:sqlite'
import { Container, token } from 'dockdi'
import { Elysia } from 'elysia'
import { argon2Hasher, type SecretHasher } from '@core/secret-hasher/secret-hasher'
import { type Clock, systemClock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { UserRepository } from '@app/user-account/user-account.ports'
import { UserAccountService } from '@app/user-account/user-account.service'
import { createAtomicWrite } from '@data/atomic-write'
import { SqliteAuditRepository } from '@data/repo-adapters/audit-record.repo'
import { SqliteUserRepository } from '@data/repo-adapters/user-account.repo'

export const TOKENS = {
  clock: token<Clock>('Clock'),
  hasher: token<SecretHasher>('SecretHasher'),
  atomic: token<AtomicWrite>('AtomicWrite'),
  audit: token<AuditRepository>('AuditRepository'),
  users: token<UserRepository>('UserRepository'),
  userAccounts: token<UserAccountService>('UserAccountService'),
}

export function createContainer(db: Database, clock: Clock = systemClock): Container {
  const container = new Container()
  container.bind(TOKENS.clock).toValue(clock)
  container.bind(TOKENS.hasher).toValue(argon2Hasher)
  container.bind(TOKENS.atomic).toValue(createAtomicWrite(db))
  container.bind(TOKENS.audit).toValue(new SqliteAuditRepository(db))
  container.bind(TOKENS.users).toValue(new SqliteUserRepository(db))
  container
    .bind(TOKENS.userAccounts)
    .toClass(UserAccountService, [TOKENS.users, TOKENS.audit, TOKENS.hasher, TOKENS.clock, TOKENS.atomic])
    .inSingleton()
  return container
}

export function createApp(db: Database, clock: Clock = systemClock) {
  return new Elysia()
}
