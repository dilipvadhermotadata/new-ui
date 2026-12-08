/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of service-catalog module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/service-catalog/config'

describe('Service Catalog Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('service-catalog')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('service-catalog-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('service-catalog')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('service-catalog')
  })

  it('has directRoutesAvailable enabled', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('declares dependent translation keys with merge enabled', () => {
    expect(config.dependentTranslationKeys).toEqual(['advance-workflow-module'])
    expect(config.mergeDependentTranslationKeys).toBe(true)
  })

  it('exports all required keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining([
        'name',
        'translationKey',
        'routePrefix',
        'routeNamePrefix',
        'directRoutesAvailable',
        'dependentTranslationKeys',
        'mergeDependentTranslationKeys',
      ])
    )
  })
})
