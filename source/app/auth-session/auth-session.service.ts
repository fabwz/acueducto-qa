import { createHash, randomBytes } from 'node:crypto'
import type { SessionResolver } from '@core/access-policy/access-policy.guard'
import type { Actor } from '@core/access-policy/access-policy.rules'
import type { Clock } from '@core/system-clock/system-clock'
import type { UserAccountService } from '@app/user-account/user-account.service'
import type { SessionRepository } from './auth-session.ports'
import { isExpired } from './auth-session.rules'

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export class AuthSessionService implements SessionResolver {
  constructor(
    private readonly accounts: UserAccountService,
    private readonly sessions: SessionRepository,
    private readonly clock: Clock,
  ) {}

  async login(username: string, password: string) {
    const user = await this.accounts.authenticate(username, password)
    const token = randomBytes(32).toString('base64url')
    this.sessions.insert(hashToken(token), user.id, this.clock.now())
    return { token, user }
  }

  resolve(token: string): Actor | null {
    const idHash = hashToken(token)
    const session = this.sessions.find(idHash)
    const now = this.clock.now()
    if (!session || session.revokedAt || !session.userActive || isExpired(session, now)) return null
    this.sessions.touch(idHash, now)
    return session.actor
  }

  logout(token: string): void {
    this.sessions.revoke(hashToken(token), this.clock.now())
  }
}
