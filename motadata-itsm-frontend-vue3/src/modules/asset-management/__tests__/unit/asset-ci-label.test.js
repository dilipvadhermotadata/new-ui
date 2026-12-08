import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { assetCiTitle } from '../../helpers/asset-ci-label'

describe('assetCiTitle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns "asset" when only asset module is enabled', () => {
    const result = assetCiTitle(true, false)
    expect(result).toBe('asset')
  })

  it('returns "ci" when only CMDB module is enabled', () => {
    const result = assetCiTitle(false, true)
    expect(result).toBe('ci')
  })

  it('returns "asset/ci" when both modules are enabled', () => {
    const result = assetCiTitle(true, true)
    expect(result).toBe('asset/ci')
  })

  it('returns empty string when neither module is enabled', () => {
    const result = assetCiTitle(false, false)
    expect(result).toBe('')
  })
})
