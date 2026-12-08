/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of it-infrastructure module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/it-infrastructure/config'

describe('IT Infrastructure Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('it-infrastructure')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('it-infrastructure-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('support-channels')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.it-infrastructure')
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
