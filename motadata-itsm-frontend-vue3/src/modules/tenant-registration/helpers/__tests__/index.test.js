import { describe, it, expect } from 'vitest'
import { transformRegisterData } from '../index'

describe('transformRegisterData', () => {
  it('maps every field to its server-side key', () => {
    const result = transformRegisterData({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'secret123',
      companyName: 'Acme Inc',
      subDomain: 'acme',
      timezone: 'America/New_York',
      contactNo: '1234567890',
    })

    expect(result).toEqual({
      userFullName: 'John Doe',
      userEmail: 'john@example.com',
      password: 'secret123',
      companyName: 'Acme Inc',
      tenantIdentifier: 'acme',
      timezone: 'America/New_York',
      contantNumber: '1234567890',
    })
  })

  it('maps userFullName from name', () => {
    expect(transformRegisterData({ name: 'Alice' }).userFullName).toBe('Alice')
  })

  it('maps userEmail from email', () => {
    expect(transformRegisterData({ email: 'a@b.com' }).userEmail).toBe('a@b.com')
  })

  it('passes password through unchanged', () => {
    expect(transformRegisterData({ password: 'pwd!@#' }).password).toBe('pwd!@#')
  })

  it('maps companyName directly', () => {
    expect(transformRegisterData({ companyName: 'TestCo' }).companyName).toBe('TestCo')
  })

  it('maps tenantIdentifier from subDomain', () => {
    expect(transformRegisterData({ subDomain: 'tenant1' }).tenantIdentifier).toBe('tenant1')
  })

  it('maps timezone directly', () => {
    expect(transformRegisterData({ timezone: 'UTC' }).timezone).toBe('UTC')
  })

  it('maps contantNumber from contactNo (preserves source typo)', () => {
    expect(transformRegisterData({ contactNo: '5551234' }).contantNumber).toBe('5551234')
  })

  it('returns undefined for missing input fields', () => {
    const result = transformRegisterData({})
    expect(result.userFullName).toBeUndefined()
    expect(result.userEmail).toBeUndefined()
    expect(result.password).toBeUndefined()
    expect(result.companyName).toBeUndefined()
    expect(result.tenantIdentifier).toBeUndefined()
    expect(result.timezone).toBeUndefined()
    expect(result.contantNumber).toBeUndefined()
  })

  it('does not include extra fields from input', () => {
    const result = transformRegisterData({ name: 'A', extraField: 'should not appear' })
    expect(result).not.toHaveProperty('extraField')
  })

  it('returns exactly seven keys', () => {
    const result = transformRegisterData({})
    expect(Object.keys(result).sort()).toEqual(
      [
        'companyName',
        'contantNumber',
        'password',
        'tenantIdentifier',
        'timezone',
        'userEmail',
        'userFullName',
      ].sort()
    )
  })
})
