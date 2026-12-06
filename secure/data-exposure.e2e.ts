import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-08 responses and errors expose no hashes, SQL or traces', async () => {
  // Arrange
  const context = await createTestContext()
  const admin = await loginAs(context, 'admin')
  const leak = /password|hash|argon2|sqlite|select |insert |stack|node_modules|\.ts\b/i

  // Act
  const users = await context.request('GET', '/users', { cookie: admin })
  const malformed = await context.request('POST', '/users', { cookie: admin, rawBody: '{"username": ' })
  context.db.run('DROP TABLE payments')
  const broken = await context.request('GET', `/clients/${context.seed.clients.a}/statement`, { cookie: admin })

  // Assert
  expect([users.status, malformed.status, broken.status]).toEqual([200, 400, 500])
  for (const response of [users, malformed, broken]) expect(await response.text()).not.toMatch(leak)
})
