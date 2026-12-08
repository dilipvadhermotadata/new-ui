import { describe, it, expect } from 'vitest'
import config from '../config'

describe('category config', () => {
  it('exports name "category"', () => {
    expect(config.name).toBe('category')
  })

  it('has translationKey "category-module"', () => {
    expect(config.translationKey).toBe('category-module')
  })

  it('has routePrefix "category"', () => {
    expect(config.routePrefix).toBe('category')
  })

  it('has admin-scoped routeNamePrefix "admin.category"', () => {
    expect(config.routeNamePrefix).toBe('admin.category')
  })

  it('has directRoutesAvailable false (admin-only mounting)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('contains exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      [
        'directRoutesAvailable',
        'name',
        'routeNamePrefix',
        'routePrefix',
        'translationKey',
      ].sort()
    )
  })
})
