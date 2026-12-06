import type { PaymentMethod } from './bill-payment.rules'

export interface Payment {
  id: number
  invoiceId: number
  amount: number
  method: PaymentMethod
  reference: string | null
  recordedAt: string
}

export interface PaymentRepository {
  referenceExists(reference: string): boolean
  insert(payment: Omit<Payment, 'id'> & { recordedBy: number }): number
  listByClient(clientId: number): Payment[]
}
