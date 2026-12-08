import { describe, it, expect } from 'vitest'
import { transformTenantPreference } from '@/data/preference'

// The transformer only maps entries out of `preferences[]`; anything else on the
// response is dropped unless it is copied across explicitly. A flag that never
// survives this step can never reach the store, so the feature it gates stays
// silently off however correct the consuming component is.
describe('transformTenantPreference — onlyImmediateAssetRelation', () => {
  it('keeps the flag when it comes through the preferences array', () => {
    const map = transformTenantPreference({
      preferences: [
        {
          propertyKey: 'onlyImmediateAssetRelation',
          valueRest: { type: 'BooleanValueRest', value: true },
        },
      ],
    })

    expect(map.onlyImmediateAssetRelation.value).toBe(true)
  })

  it('keeps the flag when it comes as a top-level field', () => {
    const map = transformTenantPreference({
      preferences: [],
      onlyImmediateAssetRelation: true,
    })

    expect(map.onlyImmediateAssetRelation).toBe(true)
  })

  it('does not let a top-level field clobber the preferences array entry', () => {
    const map = transformTenantPreference({
      preferences: [
        {
          propertyKey: 'onlyImmediateAssetRelation',
          valueRest: { type: 'BooleanValueRest', value: true },
        },
      ],
      onlyImmediateAssetRelation: undefined,
    })

    expect(map.onlyImmediateAssetRelation.value).toBe(true)
  })

  it('leaves the flag undefined when the tenant has not set it', () => {
    const map = transformTenantPreference({ preferences: [] })

    expect(map.onlyImmediateAssetRelation).toBeUndefined()
  })
})
