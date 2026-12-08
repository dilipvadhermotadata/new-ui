import { describe, it, expect } from 'vitest'
import config from '../config'

describe('status config', () => {
  it('exposes the module name "status"', () => {
    expect(config.name).toBe('status')
  })

  it('uses translation key "status-module"', () => {
    expect(config.translationKey).toBe('status-module')
  })

  it('uses route prefix "status"', () => {
    expect(config.routePrefix).toBe('status')
  })

  it('uses route name prefix "admin.status"', () => {
    expect(config.routeNamePrefix).toBe('admin.status')
  })

  it('marks itself as an admin-child module via directRoutesAvailable=false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exposes exactly the documented keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })
})
