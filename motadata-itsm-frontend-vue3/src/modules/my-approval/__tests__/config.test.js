import { describe, it, expect } from 'vitest'
import config from '../config'

describe('my-approval config', () => {
  it('exports an object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has name set to "my-approval"', () => {
    expect(config.name).toBe('my-approval')
  })

  it('has translationKey set to "my-approval-module"', () => {
    expect(config.translationKey).toBe('my-approval-module')
  })

  it('has routePrefix set to "my-approval"', () => {
    expect(config.routePrefix).toBe('my-approval')
  })

  it('has routeNamePrefix set to "my-approval"', () => {
    expect(config.routeNamePrefix).toBe('my-approval')
  })

  // Mirrored asset/CI tabs call __t, which prefixes my-approval-module, so asset-module
  // labels must be folded into this namespace by FlotoModule's dependent-key load.
  it('declares asset-module as a merged dependent translation key', () => {
    expect(config.dependentTranslationKeys).toEqual(['asset-module'])
    expect(config.mergeDependentTranslationKeys).toBe(true)
  })

  it('does not contain unexpected keys', () => {
    const expectedKeys = [
      'name',
      'translationKey',
      'routePrefix',
      'routeNamePrefix',
      'dependentTranslationKeys',
      'mergeDependentTranslationKeys',
    ]
    expect(Object.keys(config).sort()).toEqual(expectedKeys.sort())
  })
})
