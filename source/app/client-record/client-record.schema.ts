import { z } from 'zod'

const text = z.string().max(300)

const fields = {
  name: text,
  nationalId: text,
  phone: text,
  email: text,
  address: text,
  latitude: z.number(),
  longitude: z.number(),
}

export const newClientSchema = z.object({
  ...fields,
  meterCode: text,
  initialReading: z.number().int().min(0).default(0),
})

export const clientChangesSchema = z.object({ ...fields, active: z.boolean() }).partial()

export const searchSchema = z.object({ search: z.string().trim().min(1).max(80) })

export type NewClient = z.infer<typeof newClientSchema>
export type ClientChanges = z.infer<typeof clientChangesSchema>
