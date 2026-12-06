import { ConflictError, DomainError, NotFoundError } from '@core/error-handler/error-handler.errors'
import { parseInput } from '@core/error-handler/error-handler.input'
import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { ClientRepository } from '@app/client-record/client-record.ports'
import { calculateConsumption } from '@app/water-billing/water-billing.rules'
import type { WaterBillingService } from '@app/water-billing/water-billing.service'
import type { ReadingRepository } from './meter-reading.ports'
import { batchItemSchema, type NewReading } from './meter-reading.schema'

export class MeterReadingService {
  constructor(
    private readonly readings: ReadingRepository,
    private readonly clients: ClientRepository,
    private readonly billing: WaterBillingService,
    private readonly audit: AuditRepository,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  /** Saves the reading, its invoice and the audit entries together. */
  record(input: NewReading, actorId: number) {
    return this.atomic(() => {
      const sent = this.readings.findByCaptureId(input.captureId)
      if (sent) {
        if (sent.meterCode !== input.meterCode || sent.period !== input.period || sent.value !== input.value) {
          throw new ConflictError('Capture id was already used for another reading')
        }
        return { status: 'duplicate' as const, reading: sent, invoice: this.billing.findByReading(sent.id) }
      }

      const meter = this.clients.findMeter(input.meterCode)
      if (!meter) throw new NotFoundError()
      const previous = this.readings.latestOfMeter(meter.id)
      if (previous && input.period <= previous.period) {
        throw new ConflictError('A reading for this period or a later one already exists')
      }
      const consumption = calculateConsumption(previous?.value ?? meter.initialReading, input.value)

      const recordedAt = this.clock.now()
      const id = this.readings.insert({ ...input, meterId: meter.id, recordedBy: actorId, recordedAt })
      this.audit.append({ userId: actorId, action: 'create', entity: 'reading', recordId: id, newValue: input }, recordedAt)
      return { status: 'created' as const, reading: { id, ...input }, invoice: this.billing.issue(id, consumption, actorId) }
    })
  }

  /** Each item succeeds or fails alone; results keep the order they were sent in. */
  recordBatch(items: unknown[], actorId: number) {
    const periodOf = (item: unknown) => {
      const period = (item as { period?: unknown } | null)?.period
      return typeof period === 'string' ? period : ''
    }
    const oldestFirst = items.map((item, index) => ({ item, index })).sort((a, b) => periodOf(a.item).localeCompare(periodOf(b.item)))

    return oldestFirst
      .map(({ item, index }) => {
        const captureId = (item as { captureId?: unknown } | null)?.captureId ?? null
        try {
          const { status, invoice } = this.record(parseInput(batchItemSchema, item), actorId)
          return { index, captureId, status, invoiceId: invoice?.id }
        } catch (error) {
          if (!(error instanceof DomainError)) throw error
          return { index, captureId, status: 'rejected' as const, error: error.message }
        }
      })
      .sort((a, b) => a.index - b.index)
  }
}
