import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockTransformList, mockTransformForServer } = vi.hoisted(() => ({
  mockTransformList: vi.fn((d) => ({ ...d, transformed: true })),
  mockTransformForServer: vi.fn((d) => ({ ...d, forServer: true })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@data/automatic-patch-deployment', () => ({
  transformAutoPatchDeploymentList: mockTransformList,
  transformAutoPatchDeploymentForServer: mockTransformForServer,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))

import {
  getAutomaticPatchDeploymentsApi,
  createAutomaticPatchDeploymentApi,
  updateAutomaticPatchDeploymentApi,
  deleteAutomaticPatchDeploymentApi,
  getAutomaticPatchDeploymentApi,
  toggleEnablePatchDeploymentApi,
} from '../automatic-patch-deployment-api'

describe('automatic-patch-deployment-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAutomaticPatchDeploymentsApi', () => {
    it('posts to autopatchdeploy/search/byqual with correct params', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAutomaticPatchDeploymentsApi({}, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        'autopatchdeploy/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutomaticPatchDeploymentsApi({}, undefined, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        'autopatchdeploy/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('transforms each item using transformAutoPatchDeploymentList', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getAutomaticPatchDeploymentsApi({}, 10, 0)
      expect(mockTransformList).toHaveBeenCalledTimes(2)
      expect(result.items[0].transformed).toBe(true)
    })
  })

  describe('createAutomaticPatchDeploymentApi', () => {
    it('posts to /autopatchdeploy with transformed data', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createAutomaticPatchDeploymentApi({ name: 'test' })
      expect(mockTransformForServer).toHaveBeenCalledWith({ name: 'test' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchdeploy',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })

    it('transforms response using transformAutoPatchDeploymentList', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await createAutomaticPatchDeploymentApi({ name: 'test' })
      expect(mockTransformList).toHaveBeenCalled()
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAutomaticPatchDeploymentApi', () => {
    it('patches /autopatchdeploy/:id with transformed data', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateAutomaticPatchDeploymentApi({ id: 5, name: 'updated' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchdeploy/5',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteAutomaticPatchDeploymentApi', () => {
    it('deletes /autopatchdeploy/:id', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteAutomaticPatchDeploymentApi(7)
      expect(mockApi.delete).toHaveBeenCalledWith('/autopatchdeploy/7', expect.any(Object))
    })
  })

  describe('getAutomaticPatchDeploymentApi', () => {
    it('gets /autopatchdeploy/:id and transforms result', async () => {
      mockApi.get.mockResolvedValue({ id: 3 })
      const result = await getAutomaticPatchDeploymentApi(3)
      expect(mockApi.get).toHaveBeenCalledWith('/autopatchdeploy/3')
      expect(result.transformed).toBe(true)
    })
  })

  describe('toggleEnablePatchDeploymentApi', () => {
    it('patches /autopatchdeploy/:id with data and transforms result', async () => {
      mockApi.patch.mockResolvedValue({ id: 2, disabled: false })
      const data = { id: 2, disabled: false }
      const result = await toggleEnablePatchDeploymentApi(data)
      expect(mockApi.patch).toHaveBeenCalledWith('/autopatchdeploy/2', data, expect.any(Object))
      expect(result.transformed).toBe(true)
    })
  })
})
