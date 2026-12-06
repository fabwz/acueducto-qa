export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 64
export const MAX_FAILED_ATTEMPTS = 5
export const LOCK_MINUTES = 15

export interface LockState {
  failedAttempts: number
  lockedUntil: Date | null
}

const COMMON_PASSWORDS = new Set(['123456', 'password', 'agua2026', '123456789012', 'password1234', 'qwertyuiop12'])

/** Returns the list of problems; an empty list means the password is accepted. */
export function validatePassword(password: string, username: string): string[] {
  const problems: string[] = []
  const size = [...password].length
  if (size < PASSWORD_MIN || size > PASSWORD_MAX) {
    problems.push(`Password must have ${PASSWORD_MIN} to ${PASSWORD_MAX} characters`)
  }
  const lower = password.toLowerCase()
  if (username && lower.includes(username.toLowerCase())) problems.push('Password must not contain the username')
  if (COMMON_PASSWORDS.has(lower)) problems.push('Password is too common')
  return problems
}

export function isLocked(state: LockState, now: Date): boolean {
  return state.lockedUntil !== null && now < state.lockedUntil
}

export function registerFailedAttempt(state: LockState, now: Date): LockState {
  // An expired lock starts a new count.
  const previous = state.lockedUntil && now >= state.lockedUntil ? 0 : state.failedAttempts
  const failedAttempts = previous + 1
  const lockedUntil = failedAttempts >= MAX_FAILED_ATTEMPTS ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null
  return { failedAttempts, lockedUntil }
}
