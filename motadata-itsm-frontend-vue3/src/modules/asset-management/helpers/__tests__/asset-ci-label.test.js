import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import { assetCiTitle } from '../asset-ci-label'

describe('assetCiTitle', () => {
  it('returns the asset key alone when only the asset module is available', () => {
    expect(assetCiTitle(true, false)).toBe('asset')
  })

  it('returns the ci key alone when only the cmdb module is available', () => {
    expect(assetCiTitle(false, true)).toBe('ci')
  })

  it('joins both keys with a slash when both modules are available', () => {
    expect(assetCiTitle(true, true)).toBe('asset/ci')
  })

  it('returns an empty string when neither module is available', () => {
    expect(assetCiTitle(false, false)).toBe('')
  })

  it('returns an empty string when called with no arguments', () => {
    expect(assetCiTitle()).toBe('')
  })

  it('treats any falsy flag as absent', () => {
    expect(assetCiTitle(undefined, null)).toBe('')
    expect(assetCiTitle(0, '')).toBe('')
  })
})
