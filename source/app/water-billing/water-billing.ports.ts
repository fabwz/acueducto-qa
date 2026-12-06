import type { InvoiceStatus } from '@app/bill-payment/bill-payment.rules'

export interface Invoice {
  id: number
  readingId: number
  clientId: number
  meterCode: string
  period: string
  consumptionM3: number
  total: number
  balance: number
  lateFee: number
  status: InvoiceStatus
  issuedAt: Date
  dueAt: Date
}

export type NewInvoice = Pick<Invoice, 'readingId' | 'consumptionM3' | 'total' | 'issuedAt' | 'dueAt'>

export interface InvoiceRepository {
  insert(invoice: NewInvoice): number
  findById(id: number): Invoice | null
  findByReading(readingId: number): Invoice | null
  listByClient(clientId: number): Invoice[]
  saveBalance(invoice: Invoice): void
}
