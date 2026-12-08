import { describe, it, expect } from 'vitest'
import config from '../config'

describe('custom-rules config', () => {
  it('declares the module name', () => {
    expect(config.name).toBe('custom-rules')
  })

  it('declares the translation key', () => {
    expect(config.translationKey).toBe('custom-rules-module')
  })

  it('declares the route prefix', () => {
    expect(config.routePrefix).toBe('custom-rules')
  })

  it('declares the route name prefix (NOT admin-scoped — matches routePrefix)', () => {
    expect(config.routeNamePrefix).toBe('custom-rules')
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
