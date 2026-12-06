import { loginAs } from '@utils/login-helper'
import { PASSWORD } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-04 brute force locks the account without revealing whether it exists', async () => {
  // Arrange
  const context = await createTestContext()
  const login = async (username: string, password: string) => {
    const response = await context.request('POST', '/auth/login', { body: { username, password } })
    return { status: response.status, body: await response.text() }
  }

  // Act
  const failures = []
  for (let attempt = 0; attempt < 5; attempt++) failures.push(await login('cashier', `wrong-password-${attempt}`))
  const locked = await login('cashier', PASSWORD)
  const unknown = await login('nobody', PASSWORD)
  context.clock.advanceMinutes(14)
  const stillLocked = await login('cashier', PASSWORD)
  context.clock.advanceMinutes(2)
  await loginAs(context, 'cashier')
  const admin = await loginAs(context, 'admin')
  const audit = await (await context.request('GET', '/audit?entity=user', { cookie: admin })).json()

  // Assert
  expect(failures.map((f) => f.status)).toEqual([401, 401, 401, 401, 401])
  expect(locked).toEqual(unknown)
  expect(locked).toEqual(failures[0])
  expect(stillLocked.status).toBe(401)
  expect(audit.entries.map((e: { action: string }) => e.action)).toContain('account_locked')
})
