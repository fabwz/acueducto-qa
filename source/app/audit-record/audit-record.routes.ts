import { Elysia } from 'elysia'
import { z } from 'zod'
import type { AccessGuard } from '@core/access-policy/access-policy.guard'
import { idSchema, parseInput } from '@core/error-handler/error-handler.input'
import type { AuditRepository } from './audit-record.ports'

const filterSchema = z.object({ entity: z.string().max(20).optional(), recordId: idSchema.optional() })

// Read only on purpose: the application offers no way to change or delete entries.
export const auditRecordRoutes = (audit: AuditRepository, guard: AccessGuard) =>
  new Elysia().get('/audit', ({ query, request }) => {
    guard.permitted(request, 'viewAudit')
    return { entries: audit.list(parseInput(filterSchema, query)) }
  })
