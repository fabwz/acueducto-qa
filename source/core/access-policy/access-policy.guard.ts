import { ForbiddenError, UnauthorizedError } from '@core/error-handler/error-handler.errors'
import { type Action, type Actor, can } from './access-policy.rules'

export const SESSION_COOKIE = 'session'

export interface SessionResolver {
  resolve(token: string): Actor | null
}

export function readSessionToken(request: Request): string | null {
  const cookies = request.headers.get('cookie')?.split(';') ?? []
  const prefix = `${SESSION_COOKIE}=`
  const match = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix))
  return match?.slice(prefix.length) || null
}

export class AccessGuard {
  constructor(private readonly sessions: SessionResolver) {}

  authenticated(request: Request): Actor {
    const token = readSessionToken(request)
    const actor = token ? this.sessions.resolve(token) : null
    if (!actor) throw new UnauthorizedError()
    return actor
  }

  permitted(request: Request, action: Action): Actor {
    const actor = this.authenticated(request)
    if (!can(actor.role, action)) throw new ForbiddenError()
    return actor
  }

  /** Staff who view invoices and clients pass; which client they may see is checked per resource. */
  invoiceViewer(request: Request): Actor {
    const actor = this.authenticated(request)
    if (actor.role !== 'client' && !can(actor.role, 'viewInvoices')) throw new ForbiddenError()
    return actor
  }
}
