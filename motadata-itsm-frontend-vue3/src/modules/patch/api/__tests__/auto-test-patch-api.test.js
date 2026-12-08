import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockTransformList, mockTransformForServer, mockTransformAutoTestDeployment } = vi.hoisted(
  () => ({
    mockTransformList: vi.fn((d) => ({ ...d, list: true })),
    mockTransformForServer: vi.fn((d) => ({ ...d, forServer: true })),
    mockTransformAutoTestDeployment: vi.fn((d) => ({ ...d, deployment: true })),
  })
)

const { mockBuildFlat, mockBuildRel } = vi.hoisted(() => ({
  mockBuildFlat: vi.fn((quals) => ({ flat: quals })),
  mockBuildRel: vi.fn((field, op, value, type, source) => ({ relQual: { field, op, value } })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@data/patch', () => ({
  transformAutoPatchForList: mockTransformList,
  transformAutoPatchForServer: mockTransformForServer,
  transformAutoTestDeployment: mockTransformAutoTestDeployment,
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRel,
  buildFlatQualificationStructure: mockBuildFlat,
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))

import {
  getApi,
  deleteApi,
  updateApi,
  toggleEnableApi,
  createApi,
  getAutoPatchDeploymentsApi,
  markDeploymentAsFailedApi,
} from '../auto-test-patch-api'

describe('auto-test-patch-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getApi', () => {
    it('posts to /autopatchtest/search/byqual with correct params', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getApi(20, 10)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 10, size: 20 } })
      )
      expect(result.total).toBe(1)
    })

    it('uses default size 1000 and offset 0', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi()
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('returns empty items when objectList is null', async () => {
      mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getApi()
      expect(result.items).toEqual([])
    })
  })

  describe('deleteApi', () => {
    it('deletes /autopatchtest/:id', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteApi({ id: 5 })
      expect(mockApi.delete).toHaveBeenCalledWith('/autopatchtest/5', expect.any(Object))
    })
  })

  describe('updateApi', () => {
    it('patches /autopatchtest/:id with transformed data', async () => {
      mockApi.patch.mockResolvedValue({ id: 3 })
      const result = await updateApi({ id: 3, name: 'test' })
      expect(mockTransformForServer).toHaveBeenCalledWith({ id: 3, name: 'test' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchtest/3',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(result.list).toBe(true)
    })
  })

  describe('toggleEnableApi', () => {
    it('patches /autopatchtest/:id with raw data', async () => {
      mockApi.patch.mockResolvedValue({ id: 4 })
      await toggleEnableApi(4, { enabled: true })
      expect(mockApi.patch).toHaveBeenCalledWith('/autopatchtest/4', { enabled: true }, expect.any(Object))
    })
  })

  describe('createApi', () => {
    it('posts to /autopatchtest with transformed data', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await createApi({ name: 'new' })
      expect(mockTransformForServer).toHaveBeenCalledWith({ name: 'new' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(result.list).toBe(true)
    })
  })

  describe('getAutoPatchDeploymentsApi', () => {
    it('posts to /autopatchtest/:id/deployments with no filter', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi(null, 10, 0, 7)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/7/deployments',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('builds qualification when filters has name', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAutoPatchDeploymentsApi({ name: 'search' }, 10, 0, 7)
      expect(mockBuildRel).toHaveBeenCalledWith('name', 'contains', 'search', 'string', 'db')
      expect(result.items[0].deployment).toBe(true)
    })

    it('builds qualification when filters has pending', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi({ pending: ['pending'] }, 10, 0, 7)
      expect(mockBuildRel).toHaveBeenCalledWith('testStatus', 'in', ['pending'], 'enum', 'db')
    })
  })

  describe('markDeploymentAsFailedApi', () => {
    it('posts to /remotedeployment/:id/failed', async () => {
      mockApi.post.mockResolvedValue({ id: 9 })
      await markDeploymentAsFailedApi(9)
      expect(mockApi.post).toHaveBeenCalledWith('/remotedeployment/9/failed')
    })
  })
})
