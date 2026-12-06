import { Elysia } from 'elysia'
import { type AccessGuard, readSessionToken, SESSION_COOKIE } from '@core/access-policy/access-policy.guard'
import { UnauthorizedError } from '@core/error-handler/error-handler.errors'
import { parseInput } from '@core/error-handler/error-handler.input'
import { LoginScreen } from '@views/login-screen'
import { loginSchema } from './auth-session.schema'
import { MAX_HOURS } from './auth-session.rules'
import type { AuthSessionService } from './auth-session.service'

const cookie = (value: string, maxAge: number) =>
  `${SESSION_COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`

const fromBrowserForm = (request: Request) =>
  request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded') ?? false

export const authSessionRoutes = (service: AuthSessionService, guard: AccessGuard) =>
  new Elysia()
    .get('/login', () => <LoginScreen />)
    .post('/auth/login', async ({ body, request, set }) => {
      const { username, password } = parseInput(loginSchema, body)
      try {
        const { token, user } = await service.login(username, password)
        set.headers['set-cookie'] = cookie(token, MAX_HOURS * 3600)
        if (fromBrowserForm(request) && user.role === 'client') {
          set.status = 303
          set.headers.location = '/portal'
        }
        return { user }
      } catch (error) {
        if (!(error instanceof UnauthorizedError) || !fromBrowserForm(request)) throw error
        set.status = 401
        return <LoginScreen error={error.message} />
      }
    })
    .post('/auth/logout', ({ request, set }) => {
      guard.authenticated(request)
      service.logout(readSessionToken(request)!)
      set.headers['set-cookie'] = cookie('', 0)
      if (fromBrowserForm(request)) {
        set.status = 303
        set.headers.location = '/login'
      }
      return { loggedOut: true }
    })
