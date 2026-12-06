import { loginAs } from '@utils/login-helper'
import { seedInvoice } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-07 a client cannot read the invoice of another client', async () => {
  // Arrange
  const context = await createTestContext()
  const foreign = seedInvoice(context.db, {
    meter: 'AC-000456', period: '2026-11', value: 31, consumption: 31, total: 9400, recordedBy: context.seed.users.reader,
  })
  const client = await loginAs(context, 'mrojas')

  // Act
  const withSession = await context.request('GET', `/invoices/${foreign}`, { cookie: client })
  const statement = await context.request('GET', `/clients/${context.seed.clients.b}/statement`, { cookie: client })
  const anonymous = await context.request('GET', `/invoices/${foreign}`)

  // Assert
  expect([403, 404]).toContain(withSession.status)
  expect([403, 404]).toContain(statement.status)
  expect(anonymous.status).toBe(401)
  for (const response of [withSession, statement, anonymous]) expect(await response.text()).not.toContain('9400')
})
