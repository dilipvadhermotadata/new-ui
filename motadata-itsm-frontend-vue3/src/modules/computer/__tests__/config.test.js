/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of computer module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/computer/config'

describe('Computer Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('computer')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('computer-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('computer')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('computer')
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
