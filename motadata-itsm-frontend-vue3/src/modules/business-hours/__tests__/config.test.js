import { describe, it, expect } from 'vitest'
import config from '../config.js'

describe('Business Hours Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('business-hours')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('business-hours-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('business-hours')
  })

  it('routeNamePrefix is admin-scoped', () => {
    expect(config.routeNamePrefix).toBe('admin.business-hours')
  })

  it('directRoutesAvailable is false (admin-child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports all required keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining([
        'name',
        'translationKey',
        'routePrefix',
        'routeNamePrefix',
        'directRoutesAvailable',
      ])
    )
  })

  it('has no extra unexpected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })
})
