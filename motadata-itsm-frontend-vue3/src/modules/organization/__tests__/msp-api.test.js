import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))

import api from '@api'
import { updateMspApi } from '../msp-api'

describe('msp-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('patches /mspconfiguration with provided data', async () => {
    api.patch.mockResolvedValueOnce({ enableMsp: true })
    const result = await updateMspApi({ enableMsp: true })
    expect(api.patch).toHaveBeenCalledWith('/mspconfiguration', { enableMsp: true }, expect.any(Object))
    expect(result).toEqual({ enableMsp: true })
  })
})
