import { describe, it, expect } from 'vitest'

import config from '../config'

describe('asset-management api config', () => {
  it('exports an object', () => {
    expect(config).toBeInstanceOf(Object)
  })

  it('has the module name', () => {
    expect(config.name).toBe('asset-management')
  })

  it('has the translation key', () => {
    expect(config.translationKey).toBe('asset-management-module')
  })

  it('has the route prefix', () => {
    expect(config.routePrefix).toBe('asset-management')
  })

  it('has the route name prefix', () => {
    expect(config.routeNamePrefix).toBe('admin.asset-management')
  })

  it('marks direct routes as unavailable (admin-child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exposes exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual([
      'directRoutesAvailable',
      'name',
      'routeNamePrefix',
      'routePrefix',
      'translationKey',
    ])
  })
})
