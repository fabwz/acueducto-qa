import { expect } from 'vitest'
import { PASSWORD } from './seed-records'
import type { TestContext } from './test-database'

/** Signs in and returns the Cookie header value for later requests. */
export async function loginAs(context: TestContext, username: string, password = PASSWORD): Promise<string> {
  const response = await context.request('POST', '/auth/login', { body: { username, password } })
  expect(response.status).toBe(200)
  return response.headers.get('set-cookie')!.split(';')[0]!
}
