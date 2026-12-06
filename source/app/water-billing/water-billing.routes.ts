import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { idSchema, parseInput } from '@core/error-handler/error-handler.input'
import type { WaterBillingService } from './water-billing.service'

export const waterBillingRoutes = (service: WaterBillingService, guard: AccessGuard) =>
  new Elysia().get('/invoices/:id', ({ params, request }) => {
    const actor = guard.invoiceViewer(request)
    return service.view(parseInput(idSchema, params.id), actor)
  })
