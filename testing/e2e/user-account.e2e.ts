import { loginAs } from '@utils/login-helper'
import { seedInvoice } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PI-03 a new cashier can record payments but cannot create users', async () => {
  // Arrange
  const context = await createTestContext()
  const invoiceId = seedInvoice(context.db, {
    meter: 'AC-000123', period: '2026-11', value: 125, consumption: 25, total: 7750, recordedBy: context.seed.users.reader,
  })
  const admin = await loginAs(context, 'admin')
  const password = 'Another-Passphrase-77'

  // Act
  const created = await context.request('POST', '/users', { cookie: admin, body: { username: 'cmendez', password, role: 'cashier' } })
  const cashier = await loginAs(context, 'cmendez', password)
  const payment = await context.request('POST', '/payments', { cookie: cashier, body: { invoiceId, amount: 1000, method: 'cash' } })
  const forbidden = await context.request('POST', '/users', { cookie: cashier, body: { username: 'intruder', password, role: 'cashier' } })

  // Assert
  expect(created.status).toBe(201)
  expect(payment.status).toBe(201)
  expect(forbidden.status).toBe(403)
})
