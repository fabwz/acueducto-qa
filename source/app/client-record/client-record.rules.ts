import type { FieldError } from '@core/error-handler/error-handler.errors'

export interface ClientData {
  name: string
  nationalId: string
  phone: string
  email: string
  address: string
  latitude: number
  longitude: number
  meterCode: string
}

export interface ValidationResult {
  valid: boolean
  errors: FieldError[]
}

/** Error fields use the ClientData keys, except coordinates, reported as "location". */
export function validateClient(data: ClientData): ValidationResult {
  throw new Error('not implemented')
}
