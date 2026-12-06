import { canAccessClientData } from '@core/access-policy/access-policy.rules'
import type { Actor } from '@core/access-policy/access-policy.rules'
import { NotFoundError } from '@core/error-handler/error-handler.errors'
import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { Invoice, InvoiceRepository } from './water-billing.ports'
import { applyLateFee, calculateDueDate, calculateTotal } from './water-billing.rules'

export class WaterBillingService {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly audit: AuditRepository,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  /** Call inside the transaction that saves the reading. */
  issue(readingId: number, consumptionM3: number, actorId: number): Invoice {
    const issuedAt = this.clock.now()
    const total = calculateTotal(consumptionM3)
    const id = this.invoices.insert({ readingId, consumptionM3, total, issuedAt, dueAt: calculateDueDate(issuedAt) })
    this.audit.append(
      { userId: actorId, action: 'create', entity: 'invoice', recordId: id, newValue: { consumptionM3, total } },
      issuedAt,
    )
    return this.invoices.findById(id)!
  }

  findByReading(readingId: number): Invoice | null {
    return this.invoices.findByReading(readingId)
  }

  /** Loads an invoice, applying the late fee first if it became due. */
  require(id: number, actorId: number): Invoice {
    const invoice = this.invoices.findById(id)
    if (!invoice) throw new NotFoundError()
    return this.settle(invoice, actorId)
  }

  /** A foreign invoice answers like a missing one, so identifiers cannot be probed. */
  view(id: number, actor: Actor): Invoice {
    const invoice = this.invoices.findById(id)
    if (!invoice || !canAccessClientData(actor, invoice.clientId)) throw new NotFoundError()
    return this.settle(invoice, actor.userId)
  }

  listByClient(clientId: number, actorId: number): Invoice[] {
    return this.invoices.listByClient(clientId).map((invoice) => this.settle(invoice, actorId))
  }

  save(previous: Invoice, next: Invoice, actorId: number): void {
    const pick = ({ balance, lateFee, status }: Invoice) => ({ balance, lateFee, status })
    this.invoices.saveBalance(next)
    this.audit.append(
      { userId: actorId, action: 'update', entity: 'invoice', recordId: next.id, oldValue: pick(previous), newValue: pick(next) },
      this.clock.now(),
    )
  }

  private settle(invoice: Invoice, actorId: number): Invoice {
    const next = applyLateFee(invoice, this.clock.now())
    if (next !== invoice) this.atomic(() => this.save(invoice, next, actorId))
    return next
  }
}
