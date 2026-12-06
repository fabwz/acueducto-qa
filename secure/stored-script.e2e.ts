import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PS-03 a stored script in the address is escaped in the portal', async () => {
  // Arrange
  const context = await createTestContext()
  const admin = await loginAs(context, 'admin')
  const payload = '<img src=x onerror=alert(1)>'

  // Act
  const saved = await context.request('PATCH', `/clients/${context.seed.clients.a}`, { cookie: admin, body: { address: payload } })
  const client = await loginAs(context, 'mrojas')
  const portal = await context.request('GET', '/portal', { cookie: client })
  const html = await portal.text()

  // Assert
  expect(saved.status).toBe(200)
  expect(portal.status).toBe(200)
  expect(html).not.toContain('<img')
  expect(html).toContain('&lt;img src=x onerror=alert(1)')
  expect(portal.headers.get('content-security-policy')).toContain("default-src 'self'")
})
