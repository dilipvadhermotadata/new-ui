/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of software-license module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/software-license/config'

describe('SoftwareLicense Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('software-license')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('software-license-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('software-license')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('software-license')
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
