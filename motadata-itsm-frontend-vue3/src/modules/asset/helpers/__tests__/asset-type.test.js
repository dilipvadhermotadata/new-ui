import { describe, it, expect } from 'vitest'
import Constants from '@/constants'
import { requiresUsedByConfirm } from '../asset-type'

describe('requiresUsedByConfirm', () => {
  it.each([
    [Constants.ASSET_HARDWARE, true],
    [Constants.ASSET_NON_IT, true],
    [Constants.ASSET_SOFTWARE, false],
    [Constants.ASSET_CONSUMABLE, false],
    [Constants.CMDB, false],
    [undefined, false],
  ])('returns %s for %s', (moduleName, expected) => {
    expect(requiresUsedByConfirm(moduleName)).toBe(expected)
  })
})
