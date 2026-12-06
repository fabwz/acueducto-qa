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
  throw new Error('not implemented')
}
