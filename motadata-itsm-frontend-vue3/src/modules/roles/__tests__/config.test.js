/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of roles module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/roles/config'

describe('Roles Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('roles')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('roles-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('roles')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.roles')
  })

  it('has directRoutesAvailable disabled (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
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
