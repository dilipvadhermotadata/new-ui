import { describe, it, expect } from 'vitest'
import config from '../../config'

describe('asset-management config', () => {
  it('has correct name', () => {
    expect(config.name).toBe('asset-management')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('asset-management-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('asset-management')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.asset-management')
  })

  it('has directRoutesAvailable set to false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('has dependentTranslationKeys array', () => {
    expect(Array.isArray(config.dependentTranslationKeys)).toBe(true)
    expect(config.dependentTranslationKeys).toContain('asset-module')
  })
})
