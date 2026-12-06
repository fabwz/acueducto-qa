export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 64
export const MAX_FAILED_ATTEMPTS = 5
export const LOCK_MINUTES = 15

export interface LockState {
  failedAttempts: number
  lockedUntil: Date | null
}

/** Returns the list of problems; an empty list means the password is accepted. */
export function validatePassword(password: string, username: string): string[] {
  throw new Error('not implemented')
}

export function isLocked(state: LockState, now: Date): boolean {
  throw new Error('not implemented')
}

export function registerFailedAttempt(state: LockState, now: Date): LockState {
  throw new Error('not implemented')
}
