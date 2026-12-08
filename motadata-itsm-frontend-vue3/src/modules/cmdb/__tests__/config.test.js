/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of cmdb module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/cmdb/config'

describe('CMDB Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('cmdb')
  })

  it('shares translationKey with asset module', () => {
    expect(config.translationKey).toBe('asset-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('cmdb')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('cmdb')
  })

  it('has directRoutesAvailable enabled', () => {
    expect(config.directRoutesAvailable).toBe(true)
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
