import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { expect, test } from 'vitest'

test('PI-06 client changes are audited and the audit log cannot be altered', async () => {
  // Arrange
  const context = await createTestContext()
  const admin = await loginAs(context, 'admin')
  const id = context.seed.clients.a

  // Act
  const updated = await context.request('PATCH', `/clients/${id}`, { cookie: admin, body: { phone: '89996666' } })
  const audit = await (await context.request('GET', `/audit?entity=client&recordId=${id}`, { cookie: admin })).json()
  const entry = audit.entries[0]
  const tampering = await Promise.all(
    ['PUT', 'PATCH', 'DELETE'].map((method) => context.request(method, `/audit/${entry.id}`, { cookie: admin })),
  )

  // Assert
  expect(updated.status).toBe(200)
  expect(entry).toMatchObject({ username: 'admin', oldValue: { phone: '88887777' }, newValue: { phone: '89996666' } })
  expect(entry.occurredAt).toBe(context.clock.now().toISOString())
  expect(tampering.map((r) => r.status)).toEqual([404, 404, 404])
  expect(() => context.db.run('UPDATE audit_log SET action = action')).toThrow()
  expect(() => context.db.run('DELETE FROM audit_log')).toThrow()
})
