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
  throw new Error('not implemented')
}

export function calculateTotal(consumptionM3: number): number {
  throw new Error('not implemented')
}

export function calculateDueDate(issuedAt: Date): Date {
  throw new Error('not implemented')
}

/** Returns the same object when no fee applies; the fee is applied only once. */
export function applyLateFee<T extends LateFeeState>(invoice: T, now: Date): T {
  throw new Error('not implemented')
}
