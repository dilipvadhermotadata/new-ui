import { describe, it, expect } from 'vitest'
import config from '../config'

describe('user-groups config', () => {
  it('declares the module name', () => {
    expect(config.name).toBe('user-groups')
  })

  it('declares a translation key', () => {
    expect(config.translationKey).toBe('user-groups-module')
  })

  it('declares the route prefix', () => {
    expect(config.routePrefix).toBe('user-groups')
  })

  it('declares the admin-scoped route name prefix', () => {
    expect(config.routeNamePrefix).toBe('admin.user-groups')
  })

  it('opts out of direct routes (admin-child registration)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
