import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { parseInput } from '@core/error-handler/error-handler.input'
import { paymentSchema } from './bill-payment.schema'
import type { BillPaymentService } from './bill-payment.service'

export const billPaymentRoutes = (service: BillPaymentService, guard: AccessGuard) =>
  new Elysia().post('/payments', ({ body, request, set }) => {
    const actor = guard.permitted(request, 'recordPayments')
    const result = service.record(parseInput(paymentSchema, body), actor.userId)
    set.status = 201
    return result
  })
