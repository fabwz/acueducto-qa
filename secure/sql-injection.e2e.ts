import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-01 SQL injection in the login does not open a session', async () => {
  // Arrange
  const context = await createTestContext()

  // Act
  const response = await context.request('POST', '/auth/login', { body: { username: "' OR '1'='1' --", password: 'anything' } })
  const text = await response.text()

  // Assert
  expect([400, 401]).toContain(response.status)
  expect(response.headers.get('set-cookie')).toBeNull()
  expect(context.count('sessions')).toBe(0)
  expect(text).not.toMatch(/sql|syntax|select/i)
})

test('PS-02 SQL injection in the client search is treated as data', async () => {
  // Arrange
  const context = await createTestContext()
  const cashier = await loginAs(context, 'cashier')
  const search = (term: string) => context.request('GET', `/clients?search=${encodeURIComponent(term)}`, { cookie: cashier })

  // Act
  const responses = [await search("' OR '1'='1"), await search("'; DROP TABLE clients; --"), await search('%')]

  // Assert
  expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
  for (const response of responses) expect((await response.json()).clients).toEqual([])
  expect(context.count('clients')).toBe(2)
})
