import { z } from 'zod'
import { ROLES } from '@core/access-policy/access-policy.rules'

const username = z.string().max(64)
const password = z.string().max(128)
const clientId = z.number().int().positive().nullable().optional()

export const newUserSchema = z.object({ username, password, role: z.enum(ROLES), clientId })

export const userChangesSchema = z.object({
  username: username.optional(),
  password: password.optional(),
  active: z.boolean().optional(),
  unlock: z.boolean().optional(),
})

export const roleChangeSchema = z.object({ role: z.enum(ROLES), clientId })
