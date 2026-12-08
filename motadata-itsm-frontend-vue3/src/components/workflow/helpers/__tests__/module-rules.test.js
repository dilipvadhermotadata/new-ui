/**
 * Test type: Unit (pure module rules)
 * Covers: the module-compatibility and array-output invariants shared by the
 * reference-node dropdown, the action drawers and the action dispatcher.
 */
import { describe, it, expect } from 'vitest'
import constants from '@/constants'
import {
  ARRAY_OUTPUT_ACTION_KEYS,
  areModulesCompatible,
  hasArrayOutput,
  isAssetModuleName,
  isCmdbModuleName,
  isRequestFamily,
  toQualificationModule,
} from '../module-rules'

describe('isAssetModuleName', () => {
  it.each([constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE, constants.ASSET_NON_IT])(
    'accepts the concrete asset module %s',
    (moduleName) => {
      expect(isAssetModuleName(moduleName)).toBe(true)
    }
  )

  it('rejects the parent asset family, which no node carries', () => {
    expect(isAssetModuleName(constants.ASSET)).toBe(false)
  })

  it.each([constants.CMDB, constants.REQUEST, undefined, null, ''])('rejects %s', (moduleName) => {
    expect(isAssetModuleName(moduleName)).toBe(false)
  })
})

describe('isCmdbModuleName', () => {
  it('accepts cmdb', () => {
    expect(isCmdbModuleName(constants.CMDB)).toBe(true)
  })

  it('rejects an asset module', () => {
    expect(isCmdbModuleName(constants.ASSET_HARDWARE)).toBe(false)
  })
})

describe('areModulesCompatible', () => {
  it('accepts an exact match', () => {
    expect(areModulesCompatible(constants.CHANGE, constants.CHANGE)).toBe(true)
  })

  it('treats request and service catalog as interchangeable, both directions', () => {
    expect(areModulesCompatible(constants.REQUEST, constants.SERVICE_CATALOG)).toBe(true)
    expect(areModulesCompatible(constants.SERVICE_CATALOG, constants.REQUEST)).toBe(true)
  })

  it('rejects two unrelated modules', () => {
    expect(areModulesCompatible(constants.REQUEST, constants.PROBLEM)).toBe(false)
  })

  it('rejects a missing source module even when the target is missing too', () => {
    expect(areModulesCompatible(undefined, undefined)).toBe(false)
    expect(areModulesCompatible('', '')).toBe(false)
  })
})

describe('toQualificationModule', () => {
  it('maps service catalog onto request', () => {
    expect(toQualificationModule(constants.SERVICE_CATALOG)).toBe(constants.REQUEST)
  })

  it('leaves every other module untouched', () => {
    expect(toQualificationModule(constants.ASSET_HARDWARE)).toBe(constants.ASSET_HARDWARE)
    expect(toQualificationModule(undefined)).toBeUndefined()
  })
})

describe('isRequestFamily', () => {
  it('accepts both members', () => {
    expect(isRequestFamily(constants.REQUEST)).toBe(true)
    expect(isRequestFamily(constants.SERVICE_CATALOG)).toBe(true)
  })

  it('rejects a non-member', () => {
    expect(isRequestFamily(constants.CHANGE)).toBe(false)
  })
})

describe('hasArrayOutput', () => {
  it('is true when the node declares an array output', () => {
    expect(hasArrayOutput({ output: { isArray: true } })).toBe(true)
  })

  it.each(ARRAY_OUTPUT_ACTION_KEYS)('is true for the %s action', (propKey) => {
    expect(hasArrayOutput({ attributes: { nodeActionPropKey: propKey } })).toBe(true)
  })

  it('is false for a single-record action', () => {
    expect(hasArrayOutput({ attributes: { nodeActionPropKey: 'get_record' } })).toBe(false)
  })

  it('is false for a node with neither output nor attributes', () => {
    expect(hasArrayOutput({})).toBe(false)
    expect(hasArrayOutput(undefined)).toBe(false)
  })

  it('does not treat a non-boolean isArray as an array output', () => {
    expect(hasArrayOutput({ output: { isArray: 'true' } })).toBe(false)
  })
})
