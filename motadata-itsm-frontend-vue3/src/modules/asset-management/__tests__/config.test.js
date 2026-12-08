import { describe, it, expect, vi, beforeEach } from 'vitest'

import config from '../config.js'

describe('asset-management config', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('exports a config object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has name "asset-management"', () => {
    expect(config.name).toBe('asset-management')
  })

  it('has translationKey "asset-management-module"', () => {
    expect(config.translationKey).toBe('asset-management-module')
  })

  it('has routePrefix "asset-management"', () => {
    expect(config.routePrefix).toBe('asset-management')
  })

  it('has routeNamePrefix "admin.asset-management"', () => {
    expect(config.routeNamePrefix).toBe('admin.asset-management')
  })

  it('has directRoutesAvailable: false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('has dependentTranslationKeys array', () => {
    expect(Array.isArray(config.dependentTranslationKeys)).toBe(true)
    expect(config.dependentTranslationKeys).toContain('asset-module')
  })
})
