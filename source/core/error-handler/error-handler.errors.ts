export interface FieldError {
  field: string
  message: string
}

export class DomainError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: FieldError[],
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class ValidationError extends DomainError {
  constructor(message = 'Invalid data', fields?: FieldError[]) {
    super(400, 'invalid_data', message, fields)
  }
}

export class InvalidReadingError extends ValidationError {}

export class InvalidPaymentError extends ValidationError {}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super(401, 'unauthorized', message)
  }
}

export class ForbiddenError extends DomainError {
  constructor() {
    super(403, 'forbidden', 'You do not have permission to do this')
  }
}

export class NotFoundError extends DomainError {
  constructor() {
    super(404, 'not_found', 'Resource not found')
  }
}

export class ConflictError extends DomainError {
  constructor(message = 'Resource already exists') {
    super(409, 'conflict', message)
  }
}
