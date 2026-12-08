/**
 * Test type: Unit (mandatory) — config.js shape.
 */
import { describe, it, expect } from 'vitest'
import config from '../config.js'

describe('digital-signature config', () => {
  it('exports a plain object', () => {
    expect(config).toBeTypeOf('object')
    expect(config).not.toBeNull()
  })

  it('has name "digital-signature"', () => {
    expect(config.name).toBe('digital-signature')
  })

  it('has translationKey "digital-signature"', () => {
    expect(config.translationKey).toBe('digital-signature')
  })

  it('has routePrefix "admin" — registered as child of /admin', () => {
    expect(config.routePrefix).toBe('admin')
  })

  it('has routeNamePrefix "digital-signature"', () => {
    expect(config.routeNamePrefix).toBe('digital-signature')
  })

  it('does NOT define directRoutesAvailable (defaults to BaseModule behaviour)', () => {
    // Module.routes is empty anyway; absence keeps BaseModule.getRoutes returning this.routes
    expect(config.directRoutesAvailable).toBeUndefined()
  })

  it('does NOT define a routes array (routes registered via admin-routes)', () => {
    expect(config.routes).toBeUndefined()
  })
})
