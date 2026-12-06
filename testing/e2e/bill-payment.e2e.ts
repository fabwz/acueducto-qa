import { loginAs } from '@utils/login-helper'
import { seedInvoice } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PI-02 payments update the invoice, the statement and the audit log', async () => {
  // Arrange
  const context = await createTestContext()
  const invoiceId = seedInvoice(context.db, {
    meter: 'AC-000123', period: '2026-11', value: 125, consumption: 25, total: 7750, recordedBy: context.seed.users.reader,
  })
  const cashier = await loginAs(context, 'cashier')
  const pay = (amount: number) => context.request('POST', '/payments', { cookie: cashier, body: { invoiceId, amount, method: 'cash' } })
  const statement = async () =>
    (await context.request('GET', `/clients/${context.seed.clients.a}/statement`, { cookie: cashier })).json()

  // Act
  const first = await pay(3000)
  const afterFirst = await statement()
  const second = await pay(4750)
  const afterSecond = await statement()
  const admin = await loginAs(context, 'admin')
  const audit = await (await context.request('GET', '/audit?entity=payment', { cookie: admin })).json()

  // Assert
  expect([first.status, second.status]).toEqual([201, 201])
  expect(afterFirst.balance).toBe(4750)
  expect(afterSecond.balance).toBe(0)
  expect(afterSecond.invoices[0].status).toBe('paid')
  expect(audit.entries.map((e: { username: string }) => e.username)).toEqual(['cashier', 'cashier'])
})
