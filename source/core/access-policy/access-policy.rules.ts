export const ROLES = ['administrator', 'cashier', 'reader', 'technician', 'board', 'client'] as const

export type Role = (typeof ROLES)[number]

export type Action =
  | 'manageUsers'
  | 'manageClients'
  | 'viewClients'
  | 'viewInvoices'
  | 'recordReadings'
  | 'recordPayments'
  | 'manageOperations'
  | 'viewReports'
  | 'viewAudit'

export interface Actor {
  userId: number
  username: string
  role: Role
  clientId: number | null
}

export function can(role: Role, action: Action): boolean {
  throw new Error('not implemented')
}

/** Staff who can view invoices see every client; a client sees only their own data. */
export function canAccessClientData(actor: Pick<Actor, 'role' | 'clientId'>, ownerClientId: number): boolean {
  throw new Error('not implemented')
}
