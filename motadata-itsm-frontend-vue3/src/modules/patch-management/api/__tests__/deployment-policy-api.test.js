/**
 * @testType Unit
 * @covers src/modules/patch-management/api/deployment-policy-api.js
 * @description Tests CRUD operations for deployment policies, covering list, create, update,
 * and delete endpoints with qualification filters and data transformation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, op, val) => ({ field, op, val })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@/data/deployment-policy', () => ({
  transformDeploymentPolicies: vi.fn((d) => ({ ...d, transformed: true })),
  transformDeploymentPoliciesForServer: vi.fn((d) => ({
    ...d,
    forServer: true,
  })),
}))

import {
  getDeploymentPoliciesApi,
  createDeploymentPoliciesApi,
  readDeploymentPoliciesApi,
  updateDeploymentPoliciesApi,
  deleteDeploymentPoliciesApi,
} from '../deployment-policy-api'

describe('deployment-policy-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDeploymentPoliciesApi', () => {
    it('calls POST /deploymentpolicy/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDeploymentPoliciesApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/deploymentpolicy/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('builds qualifications when filter.name is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDeploymentPoliciesApi({ name: 'test' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/deploymentpolicy/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getDeploymentPoliciesApi({}, 10, 0)
      expect(result.items[0]).toHaveProperty('transformed', true)
      expect(result.total).toBe(1)
    })
  })

  describe('createDeploymentPoliciesApi', () => {
    it('calls POST /deploymentpolicy with transformed data', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createDeploymentPoliciesApi({ name: 'Policy1' })
      expect(Api.post).toHaveBeenCalledWith(
        '/deploymentpolicy',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('readDeploymentPoliciesApi', () => {
    it('calls GET /deploymentpolicy/:id', async () => {
      Api.get.mockResolvedValueOnce({ id: 5 })
      await readDeploymentPoliciesApi({ id: 5 })
      expect(Api.get).toHaveBeenCalledWith('/deploymentpolicy/5')
    })
  })

  describe('updateDeploymentPoliciesApi', () => {
    it('calls PATCH /deploymentpolicy/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateDeploymentPoliciesApi({ id: 5, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/deploymentpolicy/5',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteDeploymentPoliciesApi', () => {
    it('calls DELETE /deploymentpolicy/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteDeploymentPoliciesApi(5)
      expect(Api.delete).toHaveBeenCalledWith(
        '/deploymentpolicy/5',
        expect.any(Object)
      )
    })
  })
})
