import { Elysia } from 'elysia'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { idSchema, parseInput } from '@core/error-handler/error-handler.input'
import { newUserSchema, roleChangeSchema, userChangesSchema } from './user-account.schema'
import type { UserAccountService } from './user-account.service'

export const userAccountRoutes = (service: UserAccountService, guard: AccessGuard) =>
  new Elysia()
    .post('/users', async ({ body, request, set }) => {
      const actor = guard.permitted(request, 'manageUsers')
      const user = await service.create(parseInput(newUserSchema, body), actor.userId)
      set.status = 201
      return { user }
    })
    .get('/users', ({ request }) => {
      guard.permitted(request, 'manageUsers')
      return { users: service.list() }
    })
    .patch('/users/:id', async ({ body, params, request }) => {
      const actor = guard.permitted(request, 'manageUsers')
      const changes = parseInput(userChangesSchema, body)
      return { user: await service.update(parseInput(idSchema, params.id), changes, actor.userId) }
    })
    .patch('/users/:id/role', ({ body, params, request }) => {
      const actor = guard.permitted(request, 'manageUsers')
      const { role, clientId } = parseInput(roleChangeSchema, body)
      return { user: service.changeRole(parseInput(idSchema, params.id), role, clientId ?? null, actor.userId) }
    })
