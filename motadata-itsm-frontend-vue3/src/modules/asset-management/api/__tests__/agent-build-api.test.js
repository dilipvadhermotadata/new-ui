import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/agent-build', () => ({
  transformAgentBuild: vi.fn((build) => ({ ...build, _transformed: true })),
}))

import api from '@api'
import { transformAgentBuild } from '@/data/agent-build'
import { getAgentBuildApi, updateAgentBuildApi } from '../agent-build-api'

describe('agent-build-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentBuildApi', () => {
    it('posts to the agentbuild search url with an empty body', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getAgentBuildApi({ some: 'filter' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/agentbuild/search/byqual', {}, expect.any(Object))
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getAgentBuildApi(undefined, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getAgentBuildApi(undefined, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps every entry through transformAgentBuild', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, groupByKey: 'windows$#$x64', agentType: 'full' },
          { id: 2, groupByKey: 'windows$#$x64', agentType: 'lite' },
        ],
      })
      await getAgentBuildApi(undefined, 10, 0)
      expect(transformAgentBuild).toHaveBeenCalledTimes(2)
    })

    it('groups builds by groupByKey and splits platform and arch', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, groupByKey: 'windows$#$x64', agentType: 'full' },
          { id: 2, groupByKey: 'linux$#$arm', agentType: 'full' },
        ],
      })
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toMatchObject({
        id: 'windows$#$x64',
        platform: 'windows',
        arch: 'x64',
        groupByKey: 'windows$#$x64',
      })
      expect(result.items[1]).toMatchObject({
        id: 'linux$#$arm',
        platform: 'linux',
        arch: 'arm',
      })
    })

    it('nests builds of the same group under their agentType', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, groupByKey: 'windows$#$x64', agentType: 'full' },
          { id: 2, groupByKey: 'windows$#$x64', agentType: 'lite' },
        ],
      })
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].full).toEqual([
        { id: 1, groupByKey: 'windows$#$x64', agentType: 'full', _transformed: true },
      ])
      expect(result.items[0].lite).toEqual([
        { id: 2, groupByKey: 'windows$#$x64', agentType: 'lite', _transformed: true },
      ])
    })

    it('collects multiple builds sharing one agentType into an array', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, groupByKey: 'windows$#$x64', agentType: 'full' },
          { id: 2, groupByKey: 'windows$#$x64', agentType: 'full' },
        ],
      })
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result.items[0].full).toHaveLength(2)
    })

    it('reports total as the number of groups, not of builds', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, groupByKey: 'windows$#$x64', agentType: 'full' },
          { id: 2, groupByKey: 'windows$#$x64', agentType: 'lite' },
          { id: 3, groupByKey: 'linux$#$arm', agentType: 'full' },
        ],
      })
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result.total).toBe(2)
      expect(result.total).toBe(result.items.length)
    })

    it('leaves arch undefined when the key has no separator', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, groupByKey: 'windows', agentType: 'full' }],
      })
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result.items[0].platform).toBe('windows')
      expect(result.items[0].arch).toBeUndefined()
    })

    it('returns an empty result when objectList is missing', async () => {
      api.post.mockResolvedValue({})
      const result = await getAgentBuildApi(undefined, 10, 0)
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('boom'))
      await expect(getAgentBuildApi(undefined, 10, 0)).rejects.toThrow('boom')
    })
  })

  describe('updateAgentBuildApi', () => {
    it('builds the url from platform, arch and agentType', async () => {
      api.patch.mockResolvedValue({})
      await updateAgentBuildApi({
        platform: 'windows',
        arch: 'x64',
        agentType: 'full',
        files: [],
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentbuild/windows/x64/full',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends the files as agentBuildAttachment', async () => {
      api.patch.mockResolvedValue({})
      const files = [{ name: 'agent.msi' }]
      await updateAgentBuildApi({ platform: 'p', arch: 'a', agentType: 't', files })
      expect(api.patch.mock.calls[0][1]).toEqual({ agentBuildAttachment: files })
    })

    it('sends the success message key', async () => {
      api.patch.mockResolvedValue({})
      await updateAgentBuildApi({ platform: 'p', arch: 'a', agentType: 't', files: [] })
      expect(api.patch.mock.calls[0][2]).toEqual({ message: 'updated_successfully' })
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 9 })
      await expect(
        updateAgentBuildApi({ platform: 'p', arch: 'a', agentType: 't', files: [] })
      ).resolves.toEqual({ id: 9, _transformed: true })
      expect(transformAgentBuild).toHaveBeenCalledWith({ id: 9 })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('upload failed'))
      await expect(
        updateAgentBuildApi({ platform: 'p', arch: 'a', agentType: 't', files: [] })
      ).rejects.toThrow('upload failed')
    })
  })
})
