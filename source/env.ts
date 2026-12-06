import { z } from 'zod'

const optional = z.string().optional().transform((value) => value || undefined)

export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_PATH: z.string().default('./storage/acueducto.sqlite'),
    ADMIN_USERNAME: optional,
    ADMIN_PASSWORD: optional,
  })
  .parse(process.env)
