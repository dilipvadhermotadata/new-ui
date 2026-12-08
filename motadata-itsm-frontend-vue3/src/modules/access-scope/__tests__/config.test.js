import { describe, it, expect } from 'vitest'
import config from '../config'

describe('access-scope config', () => {
  it('declares the module name as access-scope (NOT the directory name)', () => {
    expect(config.name).toBe('access-scope')
  })

  it('declares the translation key', () => {
    expect(config.translationKey).toBe('access-scope-module')
  })

  it('declares the route prefix as access-scope', () => {
    expect(config.routePrefix).toBe('access-scope')
  })

  it('declares the admin-scoped route name prefix', () => {
    expect(config.routeNamePrefix).toBe('admin.access-scope')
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
