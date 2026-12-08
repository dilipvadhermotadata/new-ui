import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@data/agent-build', () => ({
  transformAgentBuild: vi.fn((d) => ({
    ...d,
    transformed: true,
    groupByKey: d.groupByKey || 'win$#$x64',
  })),
}))

// agent-build-api.js imports from '@api' (not '@/api')
import api from '@api'
import { getAgentBuildApi, updateAgentBuildApi } from '../../api/agent-build-api'

describe('agent-build-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentBuildApi', () => {
    it('posts to /agentbuild/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBuildApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentbuild/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns items and total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getAgentBuildApi({}, 10, 0)
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })

    it('groups by groupByKey and agentType', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { groupByKey: 'windows$#$x64', agentType: 'installer' },
          { groupByKey: 'windows$#$x64', agentType: 'updater' },
        ],
        totalCount: 2,
      })
      const result = await getAgentBuildApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].platform).toBe('windows')
      expect(result.items[0].arch).toBe('x64')
    })

    it('uses defaults when limit and offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBuildApi()
      expect(api.post).toHaveBeenCalledWith(
        '/agentbuild/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAgentBuildApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('updateAgentBuildApi', () => {
    it('patches to /agentbuild/:platform/:arch/:agentType', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, groupByKey: 'linux$#$x86' })
      await updateAgentBuildApi({
        platform: 'linux',
        arch: 'x86',
        agentType: 'installer',
        files: [],
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentbuild/linux/x86/installer',
        expect.objectContaining({ agentBuildAttachment: [] }),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, groupByKey: 'linux$#$x86' })
      const result = await updateAgentBuildApi({
        platform: 'linux',
        arch: 'x86',
        agentType: 'installer',
        files: [],
      })
      expect(result.transformed).toBe(true)
    })
  })
})
