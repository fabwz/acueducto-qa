import { createApp, createContainer } from '@boot'
import { openDatabase } from '@data/db-connection'
import { ManualClock } from './manual-clock'
import { seedRecords } from './seed-records'

export interface RequestOptions {
  body?: unknown
  rawBody?: string
  cookie?: string
}

type JsonResponse = Omit<Response, 'json'> & { json(): Promise<any> }

/** A fresh in-memory database, controlled clock and application per test. */
export async function createTestContext() {
  const db = openDatabase()
  const clock = new ManualClock()
  const seed = await seedRecords(db)
  const app = createApp(db, clock)
  const container = createContainer(db, clock)

  const request = (method: string, path: string, { body, rawBody, cookie }: RequestOptions = {}): Promise<JsonResponse> => {
    const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body))
    const headers = new Headers()
    if (payload !== undefined) headers.set('content-type', 'application/json')
    if (cookie) headers.set('cookie', cookie)
    return app.handle(new Request(`https://localhost${path}`, { method, headers, body: payload }))
  }

  const count = (table: 'users' | 'clients' | 'readings' | 'invoices' | 'payments' | 'sessions') =>
    db.query<{ total: number }, []>(`SELECT count(*) AS total FROM ${table}`).get()!.total

  return { db, clock, seed, app, container, request, count }
}

export type TestContext = Awaited<ReturnType<typeof createTestContext>>
