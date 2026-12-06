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

const length = (value: string) => [...value].length

const CHECKS: { field: string; message: string; passes: (data: ClientData) => boolean }[] = [
  {
    field: 'name',
    message: 'Name must have 3 to 80 letters, spaces, apostrophes or hyphens',
    passes: ({ name }) => /^[\p{L}\p{M} '-]{3,80}$/u.test(name) && name.trim().length >= 3,
  },
  { field: 'nationalId', message: 'National ID must have 9 digits', passes: (d) => /^\d{9}$/.test(d.nationalId) },
  { field: 'phone', message: 'Phone must have 8 digits', passes: (d) => /^\d{8}$/.test(d.phone) },
  {
    field: 'email',
    message: 'Email must be valid and at most 100 characters',
    passes: ({ email }) => length(email) <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  },
  {
    field: 'address',
    message: 'Address must have 10 to 200 characters',
    passes: ({ address }) => length(address.trim()) >= 10 && length(address) <= 200,
  },
  {
    field: 'location',
    message: 'Location must be inside Costa Rica',
    passes: ({ latitude, longitude }) => latitude >= 8 && latitude <= 11.3 && longitude >= -86 && longitude <= -82.5,
  },
  { field: 'meterCode', message: 'Meter code must look like AC-000000', passes: (d) => /^AC-\d{6}$/.test(d.meterCode) },
]

/** Error fields use the ClientData keys, except coordinates, reported as "location". */
export function validateClient(data: ClientData): ValidationResult {
  const errors = CHECKS.filter((check) => !check.passes(data)).map(({ field, message }) => ({ field, message }))
  return { valid: errors.length === 0, errors }
}
