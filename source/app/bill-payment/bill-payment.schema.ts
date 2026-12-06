import { z } from 'zod'

export const paymentSchema = z.object({
  invoiceId: z.number().int().positive(),
  amount: z.number().int(),
  method: z.enum(['cash', 'transfer']),
  reference: z.string().trim().max(40).optional(),
})

export type NewPayment = z.infer<typeof paymentSchema>
