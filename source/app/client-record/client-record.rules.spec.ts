import { describe, expect, it } from 'vitest'
import { validateClient, type ClientData } from './client-record.rules'

const VALID: ClientData = {
  name: 'María Rojas Solís',
  nationalId: '204560789',
  phone: '88887777',
  email: 'maria@correo.com',
  address: '200 m norte de la escuela central',
  latitude: 10.32,
  longitude: -84.43,
  meterCode: 'AC-000123',
}

describe('validateClient', () => {
  it('PU-07 client with valid data', () => {
    // Arrange
    const data = { ...VALID }

    // Act
    const result = validateClient(data)

    // Assert
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('PU-08 national id and phone with wrong format', () => {
    // Arrange
    const data = { ...VALID, nationalId: '20456A', phone: '8888' }

    // Act
    const result = validateClient(data)

    // Assert
    expect(result.valid).toBe(false)
    expect(result.errors.map((error) => error.field)).toEqual(['nationalId', 'phone'])
  })

  it('PU-09 maximum name length', () => {
    // Arrange
    const atLimit = { ...VALID, name: 'A'.repeat(80) }
    const overLimit = { ...VALID, name: 'A'.repeat(81) }

    // Act
    const accepted = validateClient(atLimit)
    const rejected = validateClient(overLimit)

    // Assert
    expect(accepted.valid).toBe(true)
    expect(rejected.valid).toBe(false)
    expect(rejected.errors.map((error) => error.field)).toEqual(['name'])
  })

  it('PU-10 forbidden characters in the name', () => {
    // Arrange
    const data = { ...VALID, name: '<script>alert(1)</script>' }

    // Act
    const result = validateClient(data)

    // Assert
    expect(result.valid).toBe(false)
    expect(result.errors.map((error) => error.field)).toEqual(['name'])
  })

  it('PU-11 location outside Costa Rica', () => {
    // Arrange
    const data = { ...VALID, latitude: 40.41, longitude: -3.7 }

    // Act
    const result = validateClient(data)

    // Assert
    expect(result.valid).toBe(false)
    expect(result.errors.map((error) => error.field)).toEqual(['location'])
  })
})
