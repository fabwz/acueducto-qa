import type { Role } from '@core/access-policy/access-policy.rules'
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from '@core/error-handler/error-handler.errors'
import type { SecretHasher } from '@core/secret-hasher/secret-hasher'
import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { NewUser, PublicUser, User, UserChanges, UserRepository } from './user-account.ports'
import { isLocked, registerFailedAttempt, validatePassword } from './user-account.rules'

const INVALID_CREDENTIALS = 'Invalid credentials'

const toPublic = ({ id, username, role, clientId, active }: User): PublicUser => ({ id, username, role, clientId, active })

function assertUsername(username: string): void {
  if (!/^[a-z0-9._-]{3,32}$/i.test(username)) {
    throw new ValidationError('Invalid data', [{ field: 'username', message: 'Use 3 to 32 letters, digits, dots, hyphens or underscores' }])
  }
}

function assertPassword(password: string, username: string): void {
  const problems = validatePassword(password, username)
  if (problems.length) throw new ValidationError('Invalid data', problems.map((message) => ({ field: 'password', message })))
}

function assertClientLink(role: Role, clientId: number | null): void {
  if ((role === 'client') !== (clientId !== null)) {
    throw new ValidationError('Only a client user is linked to a client, and it must be')
  }
}

export class UserAccountService {
  private dummyHash?: Promise<string>

  constructor(
    private readonly users: UserRepository,
    private readonly audit: AuditRepository,
    private readonly hasher: SecretHasher,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  /** actorId is null only for the initial administrator. Throws ValidationError or ConflictError. */
  async create(input: NewUser, actorId: number | null): Promise<PublicUser> {
    const clientId = input.clientId ?? null
    assertUsername(input.username)
    assertPassword(input.password, input.username)
    assertClientLink(input.role, clientId)
    this.assertAvailable(input.username)
    const passwordHash = await this.hasher.hash(input.password)

    return this.atomic(() => {
      this.assertAvailable(input.username)
      const id = this.users.insert({ username: input.username, passwordHash, role: input.role, clientId })
      const created = toPublic(this.require(id))
      this.audit.append({ userId: actorId, action: 'create', entity: 'user', recordId: id, newValue: created }, this.clock.now())
      return created
    })
  }

  /** Throws UnauthorizedError with the same message for unknown user, bad password, inactive or locked. */
  async authenticate(username: string, password: string): Promise<PublicUser> {
    const found = this.users.findByUsername(username)
    // Unknown users cost the same hash check, so timing does not reveal which usernames exist.
    const hash = found?.passwordHash ?? (await (this.dummyHash ??= this.hasher.hash('unknown-user-placeholder')))
    const matches = await this.hasher.verify(password, hash)

    // Read again after the await: parallel attempts may have locked the account meanwhile.
    const user = found && this.users.findById(found.id)
    const now = this.clock.now()
    if (!user || !user.active || isLocked(user, now)) throw new UnauthorizedError(INVALID_CREDENTIALS)

    if (!matches) {
      this.atomic(() => {
        const state = registerFailedAttempt(user, now)
        this.users.update({ ...user, ...state })
        if (state.lockedUntil) {
          this.audit.append({ userId: user.id, action: 'account_locked', entity: 'user', recordId: user.id }, now)
        }
      })
      throw new UnauthorizedError(INVALID_CREDENTIALS)
    }

    if (user.failedAttempts || user.lockedUntil) this.users.update({ ...user, failedAttempts: 0, lockedUntil: null })
    return toPublic(user)
  }

  async update(id: number, changes: UserChanges, actorId: number): Promise<PublicUser> {
    const current = this.require(id)
    const username = changes.username ?? current.username
    if (changes.username !== undefined) assertUsername(username)
    if (changes.password !== undefined) assertPassword(changes.password, username)
    if (id === actorId && changes.active === false) throw new ValidationError('You cannot deactivate your own account')
    const passwordHash = changes.password === undefined ? undefined : await this.hasher.hash(changes.password)

    return this.atomic(() => {
      const user = this.require(id)
      if (username !== user.username) this.assertAvailable(username)
      const next: User = {
        ...user,
        username,
        passwordHash: passwordHash ?? user.passwordHash,
        active: changes.active ?? user.active,
        ...(changes.unlock ? { failedAttempts: 0, lockedUntil: null } : {}),
      }
      const now = this.clock.now()
      this.users.update(next)
      if (passwordHash || changes.active === false) this.users.revokeSessions(id, now)
      this.audit.append(
        {
          userId: actorId,
          action: 'update',
          entity: 'user',
          recordId: id,
          oldValue: toPublic(user),
          newValue: { ...toPublic(next), credentialsChanged: Boolean(passwordHash), unlocked: Boolean(changes.unlock) },
        },
        now,
      )
      return toPublic(next)
    })
  }

  changeRole(id: number, role: Role, clientId: number | null, actorId: number): PublicUser {
    if (id === actorId) throw new ValidationError('You cannot change your own role')
    assertClientLink(role, clientId)
    return this.atomic(() => {
      const user = this.require(id)
      const next = { ...user, role, clientId }
      this.users.update(next)
      this.audit.append(
        { userId: actorId, action: 'update', entity: 'user', recordId: id, oldValue: toPublic(user), newValue: toPublic(next) },
        this.clock.now(),
      )
      return toPublic(next)
    })
  }

  list(): PublicUser[] {
    return this.users.list().map(toPublic)
  }

  private require(id: number): User {
    const user = this.users.findById(id)
    if (!user) throw new NotFoundError()
    return user
  }

  private assertAvailable(username: string): void {
    if (this.users.findByUsername(username)) throw new ConflictError('Username is already taken')
  }
}
