/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of patch module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/patch/config'

describe('Patch Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('patch')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('patch-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('patch')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('patch')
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
