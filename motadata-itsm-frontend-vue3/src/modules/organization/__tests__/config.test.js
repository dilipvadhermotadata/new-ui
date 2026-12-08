/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of organization module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/organization/config'

describe('Organization Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('organization')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('organization-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('organization')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.organization')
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
