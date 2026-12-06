import type { ClientData } from './client-record.rules'

export interface Client extends Omit<ClientData, 'meterCode'> {
  id: number
  active: boolean
}

export interface Meter {
  id: number
  code: string
  clientId: number
  initialReading: number
}

export interface ClientRepository {
  findById(id: number): Client | null
  findByNationalId(nationalId: string): Client | null
  search(term: string): Client[]
  insert(client: Omit<Client, 'id' | 'active'>): number
  update(client: Client): void
  insertMeter(code: string, clientId: number, initialReading: number): void
  findMeter(code: string): Meter | null
  metersOf(clientId: number): Meter[]
}
