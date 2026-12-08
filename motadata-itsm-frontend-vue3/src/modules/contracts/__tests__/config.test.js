import { describe, it, expect } from 'vitest'
import config from '../config'

describe('contracts config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('contract')
  })

  it('has correct translation key', () => {
    expect(config.translationKey).toBe('contracts-module')
  })

  it('has correct route prefix and name prefix', () => {
    expect(config.routePrefix).toBe('contract')
    expect(config.routeNamePrefix).toBe('contract')
  })

  it('enables direct routes', () => {
    expect(config.directRoutesAvailable).toBe(true)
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
})
