import type { Clock } from '@core/system-clock/system-clock'

export class ManualClock implements Clock {
  private current: number

  constructor(start = '2026-12-05T12:00:00.000Z') {
    this.current = Date.parse(start)
  }

  now(): Date {
    return new Date(this.current)
  }

  advanceMinutes(minutes: number): void {
    this.current += minutes * 60_000
  }

  advanceDays(days: number): void {
    this.advanceMinutes(days * 24 * 60)
  }
}
