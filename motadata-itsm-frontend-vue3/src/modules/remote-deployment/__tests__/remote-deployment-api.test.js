import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _support: true })),
}))
vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForList: vi.fn((d) => ({ ...d, _list: true })),
  transformRemoteDeploymentForDetail: vi.fn((d) => ({ ...d, _detail: true })),
  transformRemoteDeploymentForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import api from '@api'
import { successToast, errorToast } from '@ui'
import {
  searchRemoteDeploymentApi,
  getApi,
  updateApi,
  createApi,
  getSupportDataApi,
  deleteApi,
  bulkDeleteApi,
  bulkUpdateApi,
} from '../remote-deployment-api.js'

describe('remote-deployment-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('searchRemoteDeploymentApi', () => {
    it('POSTs to remotedeployment/search/byqual with qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await searchRemoteDeploymentApi(
        'patch_remote_deployment',
        { quals: [1] },
        50,
        10,
        'createdTime'
      )
      expect(api.post).toHaveBeenCalledWith(
        'remotedeployment/search/byqual',
        { qualDetails: { quals: [1] } },
        expect.objectContaining({
          params: expect.objectContaining({
            offset: 10,
            size: 50,
            sort_by: 'createdTime',
            configType: 'patch',
          }),
        })
      )
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toMatchObject({ _list: true })
      expect(result.total).toBe(2)
    })

    it('omits qualDetails when no qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchRemoteDeploymentApi('patch_remote_deployment', null)
      const [, body] = api.post.mock.calls[0]
      expect(body).toEqual({})
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchRemoteDeploymentApi('packages_remote_deployment', undefined, undefined, undefined)
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.size).toBe(1000)
      expect(opts.params.offset).toBe(0)
      expect(opts.params.configType).toBe('packages')
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await searchRemoteDeploymentApi('patch_remote_deployment')
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('maps registry moduleName to "registry" configType', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchRemoteDeploymentApi('registry_remote_deployment')
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.configType).toBe('registry')
    })

    it('maps asset_configuration moduleName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchRemoteDeploymentApi('asset_configuration')
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.configType).toBe('asset_configuration')
    })

    it('maps agent_actions moduleName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchRemoteDeploymentApi('agent_actions')
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.configType).toBe('remote_agent_actions')
    })
  })

  describe('getApi', () => {
    it('GETs /remotedeployment/{id} with configType param', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getApi(5, 'patch_remote_deployment')
      expect(api.get).toHaveBeenCalledWith('/remotedeployment/5', {
        params: { configType: 'patch' },
      })
      expect(result).toMatchObject({ _detail: true, id: 5 })
    })
  })

  describe('updateApi', () => {
    it('PATCHes /remotedeployment/{id} with transformed body and configType param', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await updateApi({ id: 7, name: 'X' }, 'packages_remote_deployment')
      expect(api.patch).toHaveBeenCalledWith(
        '/remotedeployment/7',
        expect.objectContaining({ _server: true, name: 'X' }),
        expect.objectContaining({
          params: { configType: 'packages' },
          message: expect.any(String),
        })
      )
      expect(result).toMatchObject({ _detail: true })
    })

    it('does not include id in the transformed body', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateApi({ id: 99, foo: 'bar' }, 'patch_remote_deployment')
      const [, body] = api.patch.mock.calls[0]
      expect(body).not.toHaveProperty('id')
      expect(body).toMatchObject({ foo: 'bar' })
    })
  })

  describe('createApi', () => {
    it('POSTs to /remotedeployment with transformed body', async () => {
      api.post.mockResolvedValueOnce({ id: 3 })
      const result = await createApi({ name: 'New' }, 'patch_remote_deployment')
      expect(api.post).toHaveBeenCalledWith(
        '/remotedeployment',
        expect.objectContaining({ _server: true, name: 'New' }),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toMatchObject({ _detail: true, id: 3 })
    })

    it('applies transformRemoteDeploymentForDetail to the response', async () => {
      api.post.mockResolvedValueOnce({ id: 10, configId: 42 })
      const result = await createApi({ name: 'Agent Action' }, 'agent_actions')
      expect(result).toMatchObject({ _detail: true, id: 10, configId: 42 })
    })
  })

  describe('getSupportDataApi', () => {
    it('GETs remotedeployment/targetComputer/supportedData and wraps the result', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await getSupportDataApi()
      expect(api.get).toHaveBeenCalledWith('remotedeployment/targetComputer/supportedData')
      expect(result).toMatchObject({
        _support: true,
        qualifications: [{ id: 1 }],
      })
    })

    it('uses an empty array when objectList is missing', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getSupportDataApi()
      expect(result.qualifications).toEqual([])
    })
  })

  describe('deleteApi', () => {
    it('DELETEs /remotedeployment/{id} with configType param', async () => {
      api.delete.mockResolvedValueOnce(undefined)
      await deleteApi([1, 2, 3], 'patch_remote_deployment')
      expect(api.delete).toHaveBeenCalledWith(
        '/remotedeployment/1,2,3',
        expect.objectContaining({
          params: { configType: 'patch' },
          message: expect.any(String),
        })
      )
    })
  })

  describe('bulkDeleteApi', () => {
    it('DELETEs /remotedeployment/bulk/delete with objectIds and toasts on success', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkDeleteApi('patch_remote_deployment', [1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/remotedeployment/bulk/delete',
        expect.objectContaining({
          data: { objectIds: [1, 2] },
          notify: false,
          params: {},
        })
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('forwards additionalParams.forceDelete via params and toasts deleted_successfully', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkDeleteApi('packages_remote_deployment', [1], { forceDelete: true })
      const [, opts] = api.delete.mock.calls[0]
      expect(opts.params).toEqual({ forceDelete: true })
    })

    it('returns failed entries built from failerIds', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'Locked' }, 6: { userMessage: 'Missing' } },
      })
      const result = await bulkDeleteApi('patch_remote_deployment', [5, 6])
      expect(result.failed).toEqual([
        { id: 5, message: 'Locked' },
        { id: 6, message: 'Missing' },
      ])
      expect(successToast).not.toHaveBeenCalled()
    })

    it('catches network errors, fires errorToast and returns empty failed list', async () => {
      api.delete.mockRejectedValueOnce({ response: { data: { userMessage: 'boom' } } })
      const result = await bulkDeleteApi('patch_remote_deployment', [1])
      expect(errorToast).toHaveBeenCalledWith('boom')
      expect(result).toEqual({ failed: [] })
    })

    it('handles missing failerIds gracefully', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1] })
      const result = await bulkDeleteApi('patch_remote_deployment', [1])
      expect(result.failed).toEqual([])
    })
  })

  describe('bulkUpdateApi', () => {
    it('PATCHes remotedeployment/bulk/update with objectIds + updateMap', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUpdateApi('patch_remote_deployment', [1, 2], { status: 'draft' })
      expect(api.patch).toHaveBeenCalledWith(
        'remotedeployment/bulk/update',
        { objectIds: [1, 2], updateMap: { status: 'draft' } },
        expect.objectContaining({ notify: false, params: {} })
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('forwards additionalParams via params', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkUpdateApi('patch_remote_deployment', [1], {}, { recursive: true })
      const [, , opts] = api.patch.mock.calls[0]
      expect(opts.params).toEqual({ recursive: true })
    })

    it('returns failed entries from failerIds', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 9: { userMessage: 'denied' } },
      })
      const result = await bulkUpdateApi('patch_remote_deployment', [9], {})
      expect(result.failed).toEqual([{ id: 9, message: 'denied' }])
    })

    it('does not toast when successIds is empty', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await bulkUpdateApi('patch_remote_deployment', [1], {})
      expect(successToast).not.toHaveBeenCalled()
    })
  })
})
