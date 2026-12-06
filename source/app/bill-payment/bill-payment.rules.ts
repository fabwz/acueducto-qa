import { InvalidPaymentError } from '@core/error-handler/error-handler.errors'

export type PaymentMethod = 'cash' | 'transfer'
export type InvoiceStatus = 'pending' | 'paid'

export interface PaymentRequest {
  amount: number
  method: PaymentMethod
  reference?: string
}

export interface PayableInvoice {
  balance: number
  status: InvoiceStatus
}

/** Returns the new balance and status without mutating the input; throws InvalidPaymentError. */
export function applyPayment<T extends PayableInvoice>(
  invoice: T,
  payment: PaymentRequest,
  usedReferences: ReadonlySet<string> = new Set(),
): T {
  const { amount, method } = payment
  if (!Number.isInteger(amount) || amount <= 0) throw new InvalidPaymentError('Amount must be a positive whole number')
  if (amount > invoice.balance) throw new InvalidPaymentError('Amount exceeds the pending balance')
  if (method === 'transfer') {
    const reference = payment.reference?.trim()
    if (!reference) throw new InvalidPaymentError('A transfer requires a reference number')
    if (usedReferences.has(reference)) throw new InvalidPaymentError('Reference number was already used')
  }
  const balance = invoice.balance - amount
  return { ...invoice, balance, status: balance === 0 ? 'paid' : 'pending' }
}
