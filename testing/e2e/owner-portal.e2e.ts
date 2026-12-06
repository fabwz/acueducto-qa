import { loginAs } from '@utils/login-helper'
import { seedInvoice } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PI-04 a client sees only their own invoices, payments and consumption', async () => {
  // Arrange
  const context = await createTestContext()
  const recordedBy = context.seed.users.reader
  const older = seedInvoice(context.db, { meter: 'AC-000123', period: '2026-10', value: 110, consumption: 10, total: 4000, balance: 3000, recordedBy })
  const newer = seedInvoice(context.db, { meter: 'AC-000123', period: '2026-11', value: 121, consumption: 11, total: 4250, recordedBy })
  seedInvoice(context.db, { meter: 'AC-000456', period: '2026-11', value: 31, consumption: 31, total: 9400, recordedBy })
  context.db
    .query("INSERT INTO payments (invoice_id, amount, method, recorded_by, recorded_at) VALUES (?, 1000, 'cash', ?, ?)")
    .run(older, context.seed.users.cashier, context.clock.now().toISOString())
  const client = await loginAs(context, 'mrojas')

  // Act
  const response = await context.request('GET', `/clients/${context.seed.clients.a}/statement`, { cookie: client })
  const statement = await response.json()
  const portal = await context.request('GET', '/portal', { cookie: client })
  const html = await portal.text()

  // Assert
  expect(response.status).toBe(200)
  expect(statement.invoices.map((i: { id: number }) => i.id).sort()).toEqual([older, newer])
  expect(statement.invoices.map((i: { consumptionM3: number }) => i.consumptionM3).sort()).toEqual([10, 11])
  expect(statement.payments.map((p: { amount: number }) => p.amount)).toEqual([1000])
  expect(statement.balance).toBe(7250)
  expect(portal.status).toBe(200)
  expect(html).toContain('7250')
  expect(html).not.toContain('9400')
})
