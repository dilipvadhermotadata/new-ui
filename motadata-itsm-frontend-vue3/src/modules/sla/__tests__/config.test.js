/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of sla module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/sla/config'

describe('SLA Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('sla')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('sla-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('sla')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.sla')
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
