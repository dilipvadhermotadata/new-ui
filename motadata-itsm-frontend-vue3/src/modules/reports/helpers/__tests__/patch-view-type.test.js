import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { patchViewTypeOptions } from '../patch-view-type'
import constants from '@constants'

describe('patch-view-type', () => {
  it('returns 3 options', () => {
    expect(patchViewTypeOptions()).toHaveLength(3)
  })

  it('contains patch view, endpoint view, and remote deployment keys', () => {
    const keys = patchViewTypeOptions().map((o) => o.key)
    expect(keys).toEqual([
      constants.PATCH_VIEW,
      constants.ENDPOINT_VIEW,
      constants.PATCH_REMOTE_DEPLOYMENT,
    ])
  })
})
