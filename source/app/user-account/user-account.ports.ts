import type { Role } from '@core/access-policy/access-policy.rules'
import type { LockState } from './user-account.rules'

export interface User extends LockState {
  id: number
  username: string
  passwordHash: string
  role: Role
  clientId: number | null
  active: boolean
}

export type PublicUser = Pick<User, 'id' | 'username' | 'role' | 'clientId' | 'active'>

export interface NewUser {
  username: string
  password: string
  role: Role
  clientId?: number | null
}

export interface UserChanges {
  username?: string
  password?: string
  active?: boolean
  unlock?: boolean
}

export interface UserRepository {
  findById(id: number): User | null
  findByUsername(username: string): User | null
  list(): User[]
  count(): number
  insert(user: Pick<User, 'username' | 'passwordHash' | 'role' | 'clientId'>): number
  update(user: User): void
  revokeSessions(userId: number, at: Date): void
}
