import { ConflictError, NotFoundError, ValidationError } from '@core/error-handler/error-handler.errors'
import type { Clock } from '@core/system-clock/system-clock'
import type { AtomicWrite, AuditRepository } from '@app/audit-record/audit-record.ports'
import type { Client, ClientRepository } from './client-record.ports'
import { type ClientData, validateClient } from './client-record.rules'
import type { ClientChanges, NewClient } from './client-record.schema'

function assertValid(data: ClientData): void {
  const { valid, errors } = validateClient(data)
  if (!valid) throw new ValidationError('Invalid data', errors)
}

export class ClientRecordService {
  constructor(
    private readonly clients: ClientRepository,
    private readonly audit: AuditRepository,
    private readonly clock: Clock,
    private readonly atomic: AtomicWrite,
  ) {}

  create({ initialReading, ...data }: NewClient, actorId: number): Client {
    assertValid(data)
    const { meterCode, ...client } = data
    return this.atomic(() => {
      if (this.clients.findByNationalId(client.nationalId)) throw new ConflictError('National ID is already registered')
      if (this.clients.findMeter(meterCode)) throw new ConflictError('Meter code is already registered')
      const id = this.clients.insert(client)
      this.clients.insertMeter(meterCode, id, initialReading)
      this.audit.append(
        { userId: actorId, action: 'create', entity: 'client', recordId: id, newValue: { ...data, initialReading } },
        this.clock.now(),
      )
      return this.require(id)
    })
  }

  update(id: number, changes: ClientChanges, actorId: number): Client {
    return this.atomic(() => {
      const current = this.require(id)
      const next: Client = { ...current, ...changes }
      assertValid({ ...next, meterCode: this.clients.metersOf(id)[0]?.code ?? '' })
      const changed = (Object.keys(changes) as (keyof ClientChanges)[]).filter((key) => current[key] !== next[key])
      if (!changed.length) return current
      const owner = this.clients.findByNationalId(next.nationalId)
      if (owner && owner.id !== id) throw new ConflictError('National ID is already registered')
      this.clients.update(next)
      const pick = (client: Client) => Object.fromEntries(changed.map((key) => [key, client[key]]))
      this.audit.append(
        { userId: actorId, action: 'update', entity: 'client', recordId: id, oldValue: pick(current), newValue: pick(next) },
        this.clock.now(),
      )
      return next
    })
  }

  search(term: string): Client[] {
    return this.clients.search(term)
  }

  require(id: number): Client {
    const client = this.clients.findById(id)
    if (!client) throw new NotFoundError()
    return client
  }
}
