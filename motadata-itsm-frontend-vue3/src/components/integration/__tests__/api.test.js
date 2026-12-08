import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({ id: 1 }),
  },
}))

vi.mock('@/data/integration', () => ({
  transformRequestIntegrationForList: (d) => ({ ...d, listed: true }),
  transformRequestIntegration: (d) => ({ ...d, detailed: true }),
  transformJiraMetadata: (d) => ({ ...d, metadata: true }),
  transformJiraForServer: (d) => d,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
}))

import { getIntegrationApi, getJiraIssueInfoApi, createJiraApi } from '../api'
import api from '@/api'

describe('integration/api', () => {
  it('getIntegrationApi calls api.get and returns items', async () => {
    api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
    const result = await getIntegrationApi(1, 25, 0)
    expect(api.get).toHaveBeenCalled()
    expect(result.items[0].listed).toBe(true)
  })

  it('getJiraIssueInfoApi calls api.get', async () => {
    await getJiraIssueInfoApi()
    expect(api.get).toHaveBeenCalledWith('/app/integration/jira/metadata')
  })

  it('createJiraApi calls api.post', async () => {
    await createJiraApi(1, { project: 'TEST' })
    expect(api.post).toHaveBeenCalled()
  })
})
