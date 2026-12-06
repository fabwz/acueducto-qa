import type { Role } from '@core/access-policy/access-policy.rules'
import type { SecretHasher } from '@core/secret-hasher/secret-hasher'
import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { NewUser, PublicUser, UserChanges, UserRepository } from './user-account.ports'

export class UserAccountService {
  constructor(
    private readonly users: UserRepository,
    private readonly audit: AuditRepository,
    private readonly hasher: SecretHasher,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  /** actorId is null only for the initial administrator. Throws ValidationError or ConflictError. */
  async create(input: NewUser, actorId: number | null): Promise<PublicUser> {
    throw new Error('not implemented')
  }

  /** Throws UnauthorizedError with the same message for unknown user, bad password, inactive or locked. */
  async authenticate(username: string, password: string): Promise<PublicUser> {
    throw new Error('not implemented')
  }

  async update(id: number, changes: UserChanges, actorId: number): Promise<PublicUser> {
    throw new Error('not implemented')
  }

  changeRole(id: number, role: Role, clientId: number | null, actorId: number): PublicUser {
    throw new Error('not implemented')
  }

  list(): PublicUser[] {
    throw new Error('not implemented')
  }
}
