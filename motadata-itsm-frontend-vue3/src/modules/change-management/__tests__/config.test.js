import { describe, it, expect } from 'vitest'
import config from '../config'

describe('change-management config', () => {
  it('declares the module name', () => {
    expect(config.name).toBe('change-management')
  })

  it('declares the translation key', () => {
    expect(config.translationKey).toBe('change-management-module')
  })

  it('declares the route prefix', () => {
    expect(config.routePrefix).toBe('change-management')
  })

  it('declares the admin-scoped route name prefix', () => {
    expect(config.routeNamePrefix).toBe('admin.change-management')
  })

  it('opts out of direct routes (admin-child registration)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })
})
