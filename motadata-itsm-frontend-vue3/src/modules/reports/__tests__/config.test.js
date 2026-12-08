/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of reports module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/reports/config'

describe('Reports Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('reports')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('reports-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('reports')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('reports')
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
