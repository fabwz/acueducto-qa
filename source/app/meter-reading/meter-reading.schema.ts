import { uuidv7 } from 'uuidv7'
import { z } from 'zod'

export const readingSchema = z.object({
  // Offline devices send their own id; it is what makes a resend harmless.
  captureId: z.uuid().default(() => uuidv7()),
  meterCode: z.string().max(20),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  value: z.number().int().min(0),
})

// Items are validated one by one, so a bad reading does not discard the rest of the batch.
export const batchSchema = z.object({ readings: z.array(z.unknown()).min(1).max(500) })

export const batchItemSchema = readingSchema.extend({ captureId: z.uuid() })

export type NewReading = z.infer<typeof readingSchema>
