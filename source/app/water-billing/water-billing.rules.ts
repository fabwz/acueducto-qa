import { InvalidReadingError } from '@core/error-handler/error-handler.errors'

export const BASE_CHARGE = 2500
export const TIERS = [
  { upTo: 10, price: 150 },
  { upTo: 30, price: 250 },
  { upTo: Number.POSITIVE_INFINITY, price: 400 },
]
export const DUE_DAYS = 15
export const LATE_FEE_RATE = 0.02

export interface LateFeeState {
  balance: number
  lateFee: number
  dueAt: Date
}

/** Whole cubic meters; throws InvalidReadingError when the current reading is lower than the previous one. */
export function calculateConsumption(previous: number, current: number): number {
  if (!Number.isInteger(previous) || !Number.isInteger(current) || current < previous) {
    throw new InvalidReadingError('Current reading must be a whole number not lower than the previous one')
  }
  return current - previous
}

export function calculateTotal(consumptionM3: number): number {
  if (!Number.isInteger(consumptionM3) || consumptionM3 < 0) {
    throw new InvalidReadingError('Consumption must be a whole number of cubic meters')
  }
  let total = BASE_CHARGE
  let from = 0
  for (const { upTo, price } of TIERS) {
    total += Math.max(0, Math.min(consumptionM3, upTo) - from) * price
    from = upTo
  }
  return total
}

export function calculateDueDate(issuedAt: Date): Date {
  return new Date(issuedAt.getTime() + DUE_DAYS * 24 * 60 * 60 * 1000)
}

/** Returns the same object when no fee applies; the fee is applied only once. */
export function applyLateFee<T extends LateFeeState>(invoice: T, now: Date): T {
  if (invoice.balance <= 0 || invoice.lateFee > 0 || now <= invoice.dueAt) return invoice
  const fee = Math.round(invoice.balance * LATE_FEE_RATE)
  return { ...invoice, balance: invoice.balance + fee, lateFee: fee }
}
