import type { Database } from 'bun:sqlite'
import { html } from '@elysiajs/html'
import { Container, token } from 'dockdi'
import { Elysia } from 'elysia'
import { AccessGuard } from '@core/access-policy/access-policy.guard'
import { toErrorBody } from '@core/error-handler/error-handler.response'
import { SECURITY_HEADERS } from '@core/http-headers/http-headers'
import { argon2Hasher, type SecretHasher } from '@core/secret-hasher/secret-hasher'
import { type Clock, systemClock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import { auditRecordRoutes } from '@app/audit-record/audit-record.routes'
import type { SessionRepository } from '@app/auth-session/auth-session.ports'
import { authSessionRoutes } from '@app/auth-session/auth-session.routes'
import { AuthSessionService } from '@app/auth-session/auth-session.service'
import type { PaymentRepository } from '@app/bill-payment/bill-payment.ports'
import { billPaymentRoutes } from '@app/bill-payment/bill-payment.routes'
import { BillPaymentService } from '@app/bill-payment/bill-payment.service'
import type { ClientRepository } from '@app/client-record/client-record.ports'
import { clientRecordRoutes } from '@app/client-record/client-record.routes'
import { ClientRecordService } from '@app/client-record/client-record.service'
import type { ReadingRepository } from '@app/meter-reading/meter-reading.ports'
import { meterReadingRoutes } from '@app/meter-reading/meter-reading.routes'
import { MeterReadingService } from '@app/meter-reading/meter-reading.service'
import { ownerPortalRoutes } from '@app/owner-portal/owner-portal.routes'
import { OwnerPortalService } from '@app/owner-portal/owner-portal.service'
import type { UserRepository } from '@app/user-account/user-account.ports'
import { userAccountRoutes } from '@app/user-account/user-account.routes'
import { UserAccountService } from '@app/user-account/user-account.service'
import type { InvoiceRepository } from '@app/water-billing/water-billing.ports'
import { waterBillingRoutes } from '@app/water-billing/water-billing.routes'
import { WaterBillingService } from '@app/water-billing/water-billing.service'
import { createAtomicWrite } from '@data/atomic-write'
import { SqliteAuditRepository } from '@data/repo-adapters/audit-record.repo'
import { SqliteSessionRepository } from '@data/repo-adapters/auth-session.repo'
import { SqlitePaymentRepository } from '@data/repo-adapters/bill-payment.repo'
import { SqliteClientRepository } from '@data/repo-adapters/client-record.repo'
import { SqliteReadingRepository } from '@data/repo-adapters/meter-reading.repo'
import { SqliteUserRepository } from '@data/repo-adapters/user-account.repo'
import { SqliteInvoiceRepository } from '@data/repo-adapters/water-billing.repo'
import { STYLES } from '@views/shared-layout'

export const TOKENS = {
  clock: token<Clock>('Clock'),
  hasher: token<SecretHasher>('SecretHasher'),
  atomic: token<AtomicWrite>('AtomicWrite'),
  audit: token<AuditRepository>('AuditRepository'),
  users: token<UserRepository>('UserRepository'),
  sessions: token<SessionRepository>('SessionRepository'),
  clients: token<ClientRepository>('ClientRepository'),
  readings: token<ReadingRepository>('ReadingRepository'),
  invoices: token<InvoiceRepository>('InvoiceRepository'),
  payments: token<PaymentRepository>('PaymentRepository'),
  userAccounts: token<UserAccountService>('UserAccountService'),
  authSessions: token<AuthSessionService>('AuthSessionService'),
  clientRecords: token<ClientRecordService>('ClientRecordService'),
  waterBilling: token<WaterBillingService>('WaterBillingService'),
  meterReadings: token<MeterReadingService>('MeterReadingService'),
  billPayments: token<BillPaymentService>('BillPaymentService'),
  ownerPortal: token<OwnerPortalService>('OwnerPortalService'),
}

export function createContainer(db: Database, clock: Clock = systemClock): Container {
  const t = TOKENS
  const container = new Container()
  container.bind(t.clock).toValue(clock)
  container.bind(t.hasher).toValue(argon2Hasher)
  container.bind(t.atomic).toValue(createAtomicWrite(db))
  container.bind(t.audit).toValue(new SqliteAuditRepository(db))
  container.bind(t.users).toValue(new SqliteUserRepository(db))
  container.bind(t.sessions).toValue(new SqliteSessionRepository(db))
  container.bind(t.clients).toValue(new SqliteClientRepository(db))
  container.bind(t.readings).toValue(new SqliteReadingRepository(db))
  container.bind(t.invoices).toValue(new SqliteInvoiceRepository(db))
  container.bind(t.payments).toValue(new SqlitePaymentRepository(db))
  container.bind(t.userAccounts).toClass(UserAccountService, [t.users, t.audit, t.hasher, t.clock, t.atomic]).inSingleton()
  container.bind(t.authSessions).toClass(AuthSessionService, [t.userAccounts, t.sessions, t.clock]).inSingleton()
  container.bind(t.clientRecords).toClass(ClientRecordService, [t.clients, t.audit, t.clock, t.atomic]).inSingleton()
  container.bind(t.waterBilling).toClass(WaterBillingService, [t.invoices, t.audit, t.clock, t.atomic]).inSingleton()
  container
    .bind(t.meterReadings)
    .toClass(MeterReadingService, [t.readings, t.clients, t.waterBilling, t.audit, t.clock, t.atomic])
    .inSingleton()
  container.bind(t.billPayments).toClass(BillPaymentService, [t.payments, t.waterBilling, t.audit, t.clock, t.atomic]).inSingleton()
  container.bind(t.ownerPortal).toClass(OwnerPortalService, [t.clientRecords, t.clients, t.waterBilling, t.payments]).inSingleton()
  return container
}

export function createApp(db: Database, clock: Clock = systemClock) {
  const services = createContainer(db, clock)
  const guard = new AccessGuard(services.resolve(TOKENS.authSessions))

  return new Elysia()
    .onRequest(({ set }) => {
      Object.assign(set.headers, SECURITY_HEADERS)
    })
    .onError(({ code, error }) => {
      const { status, body } = toErrorBody(error, code)
      return Response.json(body, { status })
    })
    .use(html())
    .get('/styles.css', ({ set }) => {
      set.headers['content-type'] = 'text/css; charset=utf-8'
      return STYLES
    })
    .use(authSessionRoutes(services.resolve(TOKENS.authSessions), guard))
    .use(userAccountRoutes(services.resolve(TOKENS.userAccounts), guard))
    .use(clientRecordRoutes(services.resolve(TOKENS.clientRecords), guard))
    .use(meterReadingRoutes(services.resolve(TOKENS.meterReadings), guard))
    .use(waterBillingRoutes(services.resolve(TOKENS.waterBilling), guard))
    .use(billPaymentRoutes(services.resolve(TOKENS.billPayments), guard))
    .use(ownerPortalRoutes(services.resolve(TOKENS.ownerPortal), guard))
    .use(auditRecordRoutes(services.resolve(TOKENS.audit), guard))
}
