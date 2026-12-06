import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { ForbiddenError } from '@core/error-handler/error-handler.errors'
import { idSchema, parseInput } from '@core/error-handler/error-handler.input'
import { PortalScreen } from '@views/portal-screen'
import type { OwnerPortalService } from './owner-portal.service'

export const ownerPortalRoutes = (service: OwnerPortalService, guard: AccessGuard) =>
  new Elysia()
    .get('/clients/:id/statement', ({ params, request }) => {
      const actor = guard.invoiceViewer(request)
      return service.statement(parseInput(idSchema, params.id), actor)
    })
    .get('/portal', ({ request }) => {
      const actor = guard.authenticated(request)
      if (actor.role !== 'client' || actor.clientId === null) throw new ForbiddenError()
      return <PortalScreen statement={service.statement(actor.clientId, actor)} />
    })
