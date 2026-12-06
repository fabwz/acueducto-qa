import { SQLiteError } from 'bun:sqlite'
import { DomainError } from './error-handler.errors'

export interface ErrorBody {
  status: number
  body: { error: { code: string; message: string; fields?: unknown } }
}

const reply = (status: number, code: string, message: string, fields?: unknown): ErrorBody => ({
  status,
  body: { error: { code, message, fields } },
})

/** Maps any failure to a generic answer: no traces, SQL or paths leave the server. */
export function toErrorBody(error: unknown, frameworkCode: string | number): ErrorBody {
  if (error instanceof DomainError) return reply(error.status, error.code, error.message, error.fields)
  if (frameworkCode === 'NOT_FOUND') return reply(404, 'not_found', 'Resource not found')
  if (frameworkCode === 'PARSE' || frameworkCode === 'VALIDATION') {
    return reply(400, 'invalid_data', 'The request body is not valid')
  }
  if (error instanceof SQLiteError && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return reply(409, 'conflict', 'Resource already exists')
  }
  if (error instanceof SQLiteError && error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return reply(400, 'invalid_data', 'A referenced record does not exist')
  }
  console.error(error)
  return reply(500, 'internal_error', 'Something went wrong')
}
