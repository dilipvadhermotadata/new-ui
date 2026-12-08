import { describe, it, expect } from 'vitest'
import { transformRegisterData } from '../index'

describe('transformRegisterData', () => {
  it('maps all fields correctly from input to output', () => {
    const input = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      companyName: 'Acme Inc',
      password: 'secret123',
      subDomain: 'acme',
      timezone: 'America/New_York',
    }

    const result = transformRegisterData(input)

    expect(result).toEqual({
      userFirstName: 'John',
      userLastName: 'Doe',
      userEmail: 'john@example.com',
      companyName: 'Acme Inc',
      userPassword: 'secret123',
      tenantIdentifier: 'acme',
      timezone: 'America/New_York',
    })
  })

  it('maps userFirstName from firstName', () => {
    const result = transformRegisterData({ firstName: 'Alice' })
    expect(result.userFirstName).toBe('Alice')
  })

  it('maps userLastName from lastName', () => {
    const result = transformRegisterData({ lastName: 'Smith' })
    expect(result.userLastName).toBe('Smith')
  })

  it('maps userEmail from email', () => {
    const result = transformRegisterData({ email: 'a@b.com' })
    expect(result.userEmail).toBe('a@b.com')
  })

  it('maps companyName directly', () => {
    const result = transformRegisterData({ companyName: 'TestCo' })
    expect(result.companyName).toBe('TestCo')
  })

  it('maps userPassword from password', () => {
    const result = transformRegisterData({ password: 'p@ss' })
    expect(result.userPassword).toBe('p@ss')
  })

  it('maps tenantIdentifier from subDomain', () => {
    const result = transformRegisterData({ subDomain: 'tenant1' })
    expect(result.tenantIdentifier).toBe('tenant1')
  })

  it('maps timezone directly', () => {
    const result = transformRegisterData({ timezone: 'UTC' })
    expect(result.timezone).toBe('UTC')
  })

  it('returns undefined for missing fields', () => {
    const result = transformRegisterData({})
    expect(result.userFirstName).toBeUndefined()
    expect(result.userLastName).toBeUndefined()
    expect(result.userEmail).toBeUndefined()
    expect(result.companyName).toBeUndefined()
    expect(result.userPassword).toBeUndefined()
    expect(result.tenantIdentifier).toBeUndefined()
    expect(result.timezone).toBeUndefined()
  })

  it('does not include extra fields from input', () => {
    const result = transformRegisterData({
      firstName: 'A',
      extraField: 'should not appear',
    })
    expect(result).not.toHaveProperty('extraField')
    expect(Object.keys(result)).toHaveLength(7)
  })

  it('handles empty string values', () => {
    const input = {
      firstName: '',
      lastName: '',
      email: '',
      companyName: '',
      password: '',
      subDomain: '',
      timezone: '',
    }
    const result = transformRegisterData(input)
    expect(result.userFirstName).toBe('')
    expect(result.userLastName).toBe('')
    expect(result.userEmail).toBe('')
    expect(result.companyName).toBe('')
    expect(result.userPassword).toBe('')
    expect(result.tenantIdentifier).toBe('')
    expect(result.timezone).toBe('')
  })
})
