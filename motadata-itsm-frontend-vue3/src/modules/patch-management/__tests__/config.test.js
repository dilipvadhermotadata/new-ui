/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of patch-management module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/patch-management/config'

describe('Patch Management Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('patch-management')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('patch-management-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('patch-management')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.patch-management')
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
