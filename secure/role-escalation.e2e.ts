import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-05 a cashier cannot escalate to administrator', async () => {
  // Arrange
  const context = await createTestContext()
  const cashier = await loginAs(context, 'cashier')
  const snapshot = () => context.db.query('SELECT id, username, role FROM users ORDER BY id').all()
  const before = snapshot()

  // Act
  const create = await context.request('POST', '/users', {
    cookie: cashier, body: { username: 'intruder', password: 'Another-Passphrase-77', role: 'administrator' },
  })
  const promote = await context.request('PATCH', `/users/${context.seed.users.cashier}/role`, { cookie: cashier, body: { role: 'administrator' } })
  const list = await context.request('GET', '/users', { cookie: cashier })

  // Assert
  expect([create.status, promote.status, list.status]).toEqual([403, 403, 403])
  expect(snapshot()).toEqual(before)
})
