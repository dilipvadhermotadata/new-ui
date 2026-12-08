import { describe, it, expect } from 'vitest'
import Constants from '@constants'
import { ASSET_CHILD_MODULES, isAssetChildModule, resolveParentModule } from '../asset-modules'

describe('asset-modules', () => {
  describe('ASSET_CHILD_MODULES', () => {
    it('lists every asset sub-type', () => {
      // Guards the drift this helper was extracted to stop — one of the old inline
      // copies was missing asset_consumable.
      expect(ASSET_CHILD_MODULES).toEqual([
        Constants.ASSET_HARDWARE,
        Constants.ASSET_SOFTWARE,
        Constants.ASSET_NON_IT,
        Constants.ASSET_CONSUMABLE,
      ])
    })

    it('does not include the asset parent itself', () => {
      expect(ASSET_CHILD_MODULES).not.toContain(Constants.ASSET)
    })
  })

  describe('isAssetChildModule', () => {
    it.each(ASSET_CHILD_MODULES)('is true for %s', (mod) => {
      expect(isAssetChildModule(mod)).toBe(true)
    })

    it.each([Constants.ASSET, Constants.REQUEST, Constants.CMDB, Constants.ASSET_MOVEMENT])(
      'is false for %s',
      (mod) => {
        expect(isAssetChildModule(mod)).toBe(false)
      }
    )

    it('is false for missing input', () => {
      expect(isAssetChildModule(undefined)).toBe(false)
      expect(isAssetChildModule(null)).toBe(false)
      expect(isAssetChildModule('')).toBe(false)
    })
  })

  describe('resolveParentModule', () => {
    it.each(ASSET_CHILD_MODULES)('collapses %s to the asset parent', (mod) => {
      expect(resolveParentModule(mod)).toBe(Constants.ASSET)
    })

    it.each([Constants.REQUEST, Constants.CMDB, Constants.TASK, Constants.ASSET_MOVEMENT])(
      'passes %s through untouched',
      (mod) => {
        expect(resolveParentModule(mod)).toBe(mod)
      }
    )

    it('is idempotent — the asset parent stays the asset parent', () => {
      expect(resolveParentModule(Constants.ASSET)).toBe(Constants.ASSET)
      expect(resolveParentModule(resolveParentModule(Constants.ASSET_HARDWARE))).toBe(
        Constants.ASSET
      )
    })

    it('returns missing input as-is rather than inventing a module', () => {
      expect(resolveParentModule(undefined)).toBeUndefined()
      expect(resolveParentModule('')).toBe('')
    })
  })
})
