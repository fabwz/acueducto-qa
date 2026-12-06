import { z } from 'zod'
import { ValidationError } from './error-handler.errors'

/** Validates untrusted input; unknown fields are dropped, so only listed fields reach the services. */
export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  throw new ValidationError(
    'Invalid data',
    result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: 'Invalid value' })),
  )
}

export const idSchema = z.coerce.number().int().positive()
