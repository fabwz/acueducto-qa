import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { WaterBillingService } from '@app/water-billing/water-billing.service'
import type { PaymentRepository } from './bill-payment.ports'
import { applyPayment } from './bill-payment.rules'
import type { NewPayment } from './bill-payment.schema'

export class BillPaymentService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly billing: WaterBillingService,
    private readonly audit: AuditRepository,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  /** Saves the payment, the new balance and the audit entries together. */
  record(input: NewPayment, actorId: number) {
    return this.atomic(() => {
      const invoice = this.billing.require(input.invoiceId, actorId)
      const used = new Set(input.reference && this.payments.referenceExists(input.reference) ? [input.reference] : [])
      const next = applyPayment(invoice, input, used)

      const recordedAt = this.clock.now()
      const payment = {
        invoiceId: invoice.id,
        amount: input.amount,
        method: input.method,
        reference: input.method === 'transfer' ? input.reference! : null,
        recordedAt: recordedAt.toISOString(),
      }
      const id = this.payments.insert({ ...payment, recordedBy: actorId })
      this.audit.append({ userId: actorId, action: 'create', entity: 'payment', recordId: id, newValue: payment }, recordedAt)
      this.billing.save(invoice, next, actorId)
      return { payment: { id, ...payment }, invoice: next }
    })
  }
}
