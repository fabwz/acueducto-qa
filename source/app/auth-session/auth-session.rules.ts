export const IDLE_MINUTES = 15
export const MAX_HOURS = 8

export function isExpired(session: { createdAt: Date; lastActivityAt: Date }, now: Date): boolean {
  return (
    now.getTime() - session.lastActivityAt.getTime() >= IDLE_MINUTES * 60_000 ||
    now.getTime() - session.createdAt.getTime() >= MAX_HOURS * 3_600_000
  )
}
