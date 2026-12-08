import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k }))
vi.mock('@data/user-security', () => ({
  transformUserSecurity: vi.fn((d) => ({ ...d, _t: 'security' })),
  transformUserSecurityForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { getUserSecurityApi, updateUserSecurityApi } from '../user-security-api'

describe('user-security-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getUserSecurityApi gets /usersecurity and transforms', async () => {
    api.get.mockResolvedValueOnce({ mfaEnabled: true })
    const result = await getUserSecurityApi()
    expect(api.get).toHaveBeenCalledWith('/usersecurity')
    expect(result).toHaveProperty('_t', 'security')
  })

  it('updateUserSecurityApi patches /usersecurity and transforms', async () => {
    api.patch.mockResolvedValueOnce({ mfaEnabled: false })
    const result = await updateUserSecurityApi({ mfaEnabled: false })
    expect(api.patch).toHaveBeenCalledWith('/usersecurity', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'security')
  })
})
