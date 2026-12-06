import type { Database } from 'bun:sqlite'
import { Elysia } from 'elysia'
import { type Clock, systemClock } from '@core/system-clock/system-clock'

export function createApp(db: Database, clock: Clock = systemClock) {
  return new Elysia()
}
