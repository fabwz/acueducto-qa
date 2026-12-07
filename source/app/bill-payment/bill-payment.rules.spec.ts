import { describe, expect, it } from 'vitest'
import { InvalidPaymentError } from '@core/error-handler/error-handler.errors'
import { applyPayment, type PayableInvoice } from './bill-payment.rules'

const pendingInvoice = (): PayableInvoice => ({ balance: 9000, status: 'pending' })

describe('applyPayment', () => {
  it('PU-12 full payment', () => {
    // Arrange
    const invoice = pendingInvoice()

    // Act
    const result = applyPayment(invoice, { amount: 9000, method: 'cash' })

    // Assert
    expect(result.balance).toBe(0)
    expect(result.status).toBe('paid')
  })

  it('PU-13 partial payment', () => {
    // Arrange
    const invoice = pendingInvoice()

    // Act
    const result = applyPayment(invoice, { amount: 4000, method: 'cash' })

    // Assert
    expect(result.balance).toBe(5000)
    expect(result.status).toBe('pending')
  })

  it('PU-14 amounts not allowed', () => {
    // Arrange
    const invoice = pendingInvoice()

    // Act and Assert
    for (const amount of [0, -500, 9001]) {
      expect(() => applyPayment(invoice, { amount, method: 'cash' })).toThrow(InvalidPaymentError)
    }
    expect(invoice.balance).toBe(9000)
    expect(invoice.status).toBe('pending')
  })

  it('PU-15 transfer without or with repeated reference', () => {
    // Arrange
    const invoice = pendingInvoice()
    const used = new Set(['TR-1001'])

    // Act
    const withoutReference = () => applyPayment(invoice, { amount: 1000, method: 'transfer' })
    const repeatedReference = () => applyPayment(invoice, { amount: 1000, method: 'transfer', reference: 'TR-1001' }, used)

    // Assert
    expect(withoutReference).toThrow(InvalidPaymentError)
    expect(repeatedReference).toThrow(InvalidPaymentError)
  })
})
