import { describe, expect, it } from 'vitest'
import { InvalidReadingError } from '@core/error-handler/error-handler.errors'
import { applyLateFee, calculateConsumption, calculateTotal } from './water-billing.rules'

describe('calculateTotal', () => {
  it('PU-01 invoice with no consumption', () => {
    // Arrange
    const consumption = 0

    // Act
    const total = calculateTotal(consumption)

    // Assert
    expect(total).toBe(2500)
  })

  it('PU-02 upper limit of the first tier', () => {
    // Arrange
    const consumption = 10

    // Act
    const total = calculateTotal(consumption)

    // Assert
    expect(total).toBe(4000)
  })

  it('PU-03 start of the second tier', () => {
    // Arrange
    const consumption = 11

    // Act
    const total = calculateTotal(consumption)

    // Assert
    expect(total).toBe(4250)
  })

  it('PU-04 start of the third tier', () => {
    // Arrange
    const consumption = 31

    // Act
    const total = calculateTotal(consumption)

    // Assert
    expect(total).toBe(9400)
  })
})

describe('calculateConsumption', () => {
  it('PU-05 current reading lower than the previous one', () => {
    // Arrange
    const previous = 150
    const current = 140

    // Act
    const calculate = () => calculateConsumption(previous, current)

    // Assert
    expect(calculate).toThrow(InvalidReadingError)
  })
})

describe('applyLateFee', () => {
  it('PU-06 late fee on an overdue invoice', () => {
    // Arrange
    const invoice = { balance: 9000, lateFee: 0, dueAt: new Date('2026-12-16T12:00:00.000Z') }
    const now = new Date('2026-12-17T12:00:00.000Z')

    // Act
    const first = applyLateFee(invoice, now)
    const second = applyLateFee(first, now)

    // Assert
    expect(first.balance).toBe(9180)
    expect(first.lateFee).toBe(180)
    expect(second.balance).toBe(9180)
    expect(second.lateFee).toBe(180)
  })
})
