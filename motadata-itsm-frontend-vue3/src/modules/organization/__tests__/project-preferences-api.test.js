import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k }))
vi.mock('@data/project-preference', () => ({
  transformProjectConfig: vi.fn((d) => ({ ...d, _t: 'proj' })),
  transformProjectConfigForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { getProjectConfigApi, createProjectConfigApi } from '../project-preferences-api'

describe('project-preferences-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getProjectConfigApi gets /projectconfig and transforms', async () => {
    api.get.mockResolvedValueOnce({ weekStart: 'monday' })
    const result = await getProjectConfigApi()
    expect(api.get).toHaveBeenCalledWith('/projectconfig')
    expect(result).toHaveProperty('_t', 'proj')
  })

  it('createProjectConfigApi patches /projectconfig and transforms', async () => {
    api.patch.mockResolvedValueOnce({ weekStart: 'sunday' })
    const result = await createProjectConfigApi({ weekStart: 'sunday' })
    expect(api.patch).toHaveBeenCalledWith('/projectconfig', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'proj')
  })
})
