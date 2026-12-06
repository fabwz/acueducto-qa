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

const PERMISSIONS: Record<Role, readonly Action[]> = {
  administrator: ['manageUsers', 'manageClients', 'viewClients', 'viewInvoices', 'viewAudit'],
  cashier: ['viewClients', 'viewInvoices', 'recordPayments'],
  reader: ['recordReadings'],
  technician: ['manageOperations'],
  board: ['viewReports'],
  client: [],
}

export function can(role: Role, action: Action): boolean {
  return PERMISSIONS[role].includes(action)
}

/** Staff who can view invoices see every client; a client sees only their own data. */
export function canAccessClientData(actor: Pick<Actor, 'role' | 'clientId'>, ownerClientId: number): boolean {
  return can(actor.role, 'viewInvoices') || (actor.role === 'client' && actor.clientId === ownerClientId)
}
