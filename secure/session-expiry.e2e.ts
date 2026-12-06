import { loginAs } from '@utils/login-helper'
import { PASSWORD } from '@utils/seed-records'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-06 closed and expired sessions cannot be reused', async () => {
  // Arrange
  const context = await createTestContext()
  const probe = async (cookie: string) => (await context.request('GET', '/users', { cookie })).status

  // Act
  const login = await context.request('POST', '/auth/login', { body: { username: 'admin', password: PASSWORD } })
  const attributes = login.headers.get('set-cookie') ?? ''
  const closed = attributes.split(';')[0]!
  await context.request('POST', '/auth/logout', { cookie: closed })
  const afterLogout = await probe(closed)
  const idle = await loginAs(context, 'admin')
  context.clock.advanceMinutes(16)
  const afterIdle = await probe(idle)
  const long = await loginAs(context, 'admin')
  const active = []
  for (let step = 0; step < 48; step++) {
    context.clock.advanceMinutes(10)
    active.push(await probe(long))
  }

  // Assert
  expect([afterLogout, afterIdle]).toEqual([401, 401])
  expect(active.slice(0, 47).every((status) => status === 200)).toBe(true)
  expect(active[47]).toBe(401)
  expect(attributes).toContain('HttpOnly')
  expect(attributes).toContain('Secure')
  expect(attributes).toContain('SameSite=Strict')
})
