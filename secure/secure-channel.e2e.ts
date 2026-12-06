import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

// Redirect, TLS version and traffic capture are checked by hand behind Caddy.
test('PS-09 responses send HSTS', async () => {
  // Arrange
  const context = await createTestContext()

  // Act
  const response = await context.request('GET', '/login')

  // Assert
  expect(response.status).toBe(200)
  expect(response.headers.get('strict-transport-security')).toMatch(/max-age=\d{7,}/)
  expect(response.headers.get('x-content-type-options')).toBe('nosniff')
})
