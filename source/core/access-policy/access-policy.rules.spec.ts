import { describe, expect, it } from 'vitest'
import { can, canAccessClientData } from './access-policy.rules'

describe('can', () => {
  it('PU-21 cashier records payments', () => {
    // Arrange
    const role = 'cashier'

    // Act
    const allowed = can(role, 'recordPayments')

    // Assert
    expect(allowed).toBe(true)
  })

  it('PU-22 cashier cannot manage users', () => {
    // Arrange
    const role = 'cashier'

    // Act
    // Creating a user and changing a role are the same action: manageUsers.
    const allowed = can(role, 'manageUsers')

    // Assert
    expect(allowed).toBe(false)
  })

  it('PU-23 board has read-only access', () => {
    // Arrange
    const role = 'board'

    // Act
    const canViewReports = can(role, 'viewReports')
    const canRecordPayments = can(role, 'recordPayments')

    // Assert
    expect(canViewReports).toBe(true)
    expect(canRecordPayments).toBe(false)
  })
})

describe('canAccessClientData', () => {
  it('PU-24 client limited to own data', () => {
    // Arrange
    const actor = { role: 'client', clientId: 1 } as const

    // Act
    const own = canAccessClientData(actor, 1)
    const foreign = canAccessClientData(actor, 2)

    // Assert
    expect(own).toBe(true)
    expect(foreign).toBe(false)
  })
})
