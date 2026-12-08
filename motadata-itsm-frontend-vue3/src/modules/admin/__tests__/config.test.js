/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of admin module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/admin/config'

describe('Admin Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('admin')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('admin-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('admin')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin')
  })

  it('exports all required keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(['name', 'translationKey', 'routePrefix', 'routeNamePrefix'])
    )
  })
})
