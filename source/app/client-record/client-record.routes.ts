import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { idSchema, parseInput } from '@core/error-handler/error-handler.input'
import { clientChangesSchema, newClientSchema, searchSchema } from './client-record.schema'
import type { ClientRecordService } from './client-record.service'

export const clientRecordRoutes = (service: ClientRecordService, guard: AccessGuard) =>
  new Elysia()
    .post('/clients', ({ body, request, set }) => {
      const actor = guard.permitted(request, 'manageClients')
      const client = service.create(parseInput(newClientSchema, body), actor.userId)
      set.status = 201
      return { client }
    })
    .get('/clients', ({ query, request }) => {
      guard.permitted(request, 'viewClients')
      return { clients: service.search(parseInput(searchSchema, query).search) }
    })
    .patch('/clients/:id', ({ body, params, request }) => {
      const actor = guard.permitted(request, 'manageClients')
      const changes = parseInput(clientChangesSchema, body)
      return { client: service.update(parseInput(idSchema, params.id), changes, actor.userId) }
    })
