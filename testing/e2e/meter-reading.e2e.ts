import { loginAs } from '@utils/login-helper'
import { createTestContext } from '@utils/test-database'
import { uuidv7 } from 'uuidv7'
import { expect, test } from 'vitest'

test('PI-01 reading registration generates one invoice', async () => {
  // Arrange
  const context = await createTestContext()
  const reader = await loginAs(context, 'reader')
  const reading = { meterCode: 'AC-000123', period: '2026-12', value: 125 }

  // Act
  const created = await context.request('POST', '/readings', { cookie: reader, body: { ...reading, captureId: uuidv7() } })
  const { invoice } = await created.json()
  const admin = await loginAs(context, 'admin')
  const fetched = await context.request('GET', `/invoices/${invoice.id}`, { cookie: admin })
  const repeated = await context.request('POST', '/readings', { cookie: reader, body: { ...reading, captureId: uuidv7() } })

  // Assert
  expect(created.status).toBe(201)
  expect(await fetched.json()).toMatchObject({ consumptionM3: 25, total: 7750, balance: 7750, status: 'pending' })
  expect(repeated.status).toBe(409)
  expect(context.count('readings')).toBe(1)
  expect(context.count('invoices')).toBe(1)
})

test('PI-05 resending an offline batch creates no duplicates', async () => {
  // Arrange
  const context = await createTestContext()
  const reader = await loginAs(context, 'reader')
  const batch = {
    readings: [
      { captureId: uuidv7(), meterCode: 'AC-000123', period: '2026-12', value: 125 },
      { captureId: uuidv7(), meterCode: 'AC-000456', period: '2026-12', value: 10 },
    ],
  }

  // Act
  const first = await context.request('POST', '/readings/batch', { cookie: reader, body: batch })
  const second = await context.request('POST', '/readings/batch', { cookie: reader, body: batch })

  // Assert
  expect([first.status, second.status]).toEqual([200, 200])
  expect((await first.json()).results.map((r: { status: string }) => r.status)).toEqual(['created', 'created'])
  expect((await second.json()).results.map((r: { status: string }) => r.status)).toEqual(['duplicate', 'duplicate'])
  expect(context.count('readings')).toBe(2)
  expect(context.count('invoices')).toBe(2)
})
