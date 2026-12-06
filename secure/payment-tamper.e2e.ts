import { loginAs } from '@utils/login-helper'
import { seedInvoice } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-10 a tampered payment cannot rewrite the invoice', async () => {
  // Arrange
  const context = await createTestContext()
  const invoiceId = seedInvoice(context.db, {
    meter: 'AC-000123', period: '2026-11', value: 131, consumption: 31, total: 9400, balance: 9000, recordedBy: context.seed.users.reader,
  })
  const cashier = await loginAs(context, 'cashier')
  const pay = (body: object) => context.request('POST', '/payments', { cookie: cashier, body: { invoiceId, method: 'cash', ...body } })

  // Act
  const negative = await pay({ amount: -5000 })
  const tampered = await pay({ amount: 1, balance: 0, status: 'paid' })
  const invoice = await (await context.request('GET', `/invoices/${invoiceId}`, { cookie: cashier })).json()

  // Assert
  expect(negative.status).toBe(400)
  expect(tampered.status).toBe(201)
  expect(invoice).toMatchObject({ balance: 8999, status: 'pending' })
})
