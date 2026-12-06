import type { Actor } from '@core/access-policy/access-policy.rules'

export interface StoredSession {
  actor: Actor
  userActive: boolean
  createdAt: Date
  lastActivityAt: Date
  revokedAt: Date | null
}

export interface SessionRepository {
  insert(idHash: string, userId: number, at: Date): void
  find(idHash: string): StoredSession | null
  touch(idHash: string, at: Date): void
  revoke(idHash: string, at: Date): void
}
