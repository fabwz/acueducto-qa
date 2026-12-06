import { type Actor, canAccessClientData } from '@core/access-policy/access-policy.rules'
import { NotFoundError } from '@core/error-handler/error-handler.errors'
import type { PaymentRepository } from '@app/bill-payment/bill-payment.ports'
import type { ClientRepository } from '@app/client-record/client-record.ports'
import type { ClientRecordService } from '@app/client-record/client-record.service'
import type { WaterBillingService } from '@app/water-billing/water-billing.service'

export class OwnerPortalService {
  constructor(
    private readonly records: ClientRecordService,
    private readonly clients: ClientRepository,
    private readonly billing: WaterBillingService,
    private readonly payments: PaymentRepository,
  ) {}

  /** Invoices carry period and consumption, so they double as the consumption history. */
  statement(clientId: number, actor: Actor) {
    if (!canAccessClientData(actor, clientId)) throw new NotFoundError()
    const client = this.records.require(clientId)
    const invoices = this.billing.listByClient(clientId, actor.userId)
    return {
      client,
      meters: this.clients.metersOf(clientId).map((meter) => meter.code),
      balance: invoices.reduce((sum, invoice) => sum + invoice.balance, 0),
      invoices,
      payments: this.payments.listByClient(clientId),
    }
  }
}

export type Statement = ReturnType<OwnerPortalService['statement']>
