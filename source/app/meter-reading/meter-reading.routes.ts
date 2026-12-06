import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { parseInput } from '@core/error-handler/error-handler.input'
import { batchSchema, readingSchema } from './meter-reading.schema'
import type { MeterReadingService } from './meter-reading.service'

export const meterReadingRoutes = (service: MeterReadingService, guard: AccessGuard) =>
  new Elysia()
    .post('/readings', ({ body, request, set }) => {
      const actor = guard.permitted(request, 'recordReadings')
      const result = service.record(parseInput(readingSchema, body), actor.userId)
      set.status = result.status === 'created' ? 201 : 200
      return result
    })
    .post('/readings/batch', ({ body, request }) => {
      const actor = guard.permitted(request, 'recordReadings')
      return { results: service.recordBatch(parseInput(batchSchema, body).readings, actor.userId) }
    })
