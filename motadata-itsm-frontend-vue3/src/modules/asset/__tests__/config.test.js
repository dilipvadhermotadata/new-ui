/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of asset module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/asset/config'

describe('Asset Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('asset')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('asset-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('asset')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('asset')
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
