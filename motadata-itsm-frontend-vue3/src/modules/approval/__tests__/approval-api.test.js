import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _transformed: 'support' })),
  transformWorkflowForList: vi.fn((d) => ({ ...d, _transformed: 'list' })),
}))

vi.mock('@/data/approval', () => ({
  transformApprovalWorkflowForServer: vi.fn((d) => ({ ...d, _forServer: 'workflow' })),
  transformApprovalWorkflow: vi.fn((d) => ({ ...d, _transformed: 'workflow' })),
  transformApprovalSettingsForServer: vi.fn((d) => ({ ...d, _forServer: 'settings' })),
  transformApprovalSettings: vi.fn((d) => ({ ...d, _transformed: 'settings' })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildNameFilterQuery: vi.fn((name) => ({ type: 'name', value: name })),
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({
    field,
    op,
    val,
  })),
}))

import api from '@api'
import { isPortalLogin } from '@/utils/auth'
import {
  getSupportDataApi,
  createApprovalWorkflowApi,
  getApprovalWorkflowApi,
  getApprovalWorkflowsApi,
  updateApprovalWorkflowApi,
  bulkUpdateApprovalApi,
  toggleEnableApi,
  deleteApprovalWorkflowApi,
  getApprovalSettingApi,
  updateApprovalSettingApi,
} from '../approval-api'

describe('approval-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  describe('getSupportDataApi', () => {
    it('calls GET on module/approval/supportedData', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      const result = await getSupportDataApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('request/5/approval/supportedData')
      expect(result._transformed).toBe('support')
    })

    it('omits id segment when id missing', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('problem')
      expect(api.get).toHaveBeenCalledWith('problem/approval/supportedData')
    })

    it('rewrites asset_update model to asset', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('asset_update', 7)
      expect(api.get).toHaveBeenCalledWith('asset/7/approval/supportedData')
    })
  })

  describe('createApprovalWorkflowApi', () => {
    it('POSTs transformed payload with parentId in URL', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createApprovalWorkflowApi({ moduleName: 'request', parentId: 9, name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        'request/9/approvalworkflow',
        expect.objectContaining({ _forServer: 'workflow', name: 'X' }),
        expect.objectContaining({ message: 'created_successfully' })
      )
    })

    it('omits parentId segment when absent', async () => {
      api.post.mockResolvedValueOnce({})
      await createApprovalWorkflowApi({ moduleName: 'problem', name: 'Y' })
      expect(api.post.mock.calls[0][0]).toBe('problem/approvalworkflow')
    })

    it('rewrites asset_update moduleName to asset in URL', async () => {
      api.post.mockResolvedValueOnce({})
      await createApprovalWorkflowApi({ moduleName: 'asset_update', name: 'Z' })
      expect(api.post.mock.calls[0][0]).toBe('asset/approvalworkflow')
    })
  })

  describe('getApprovalWorkflowApi', () => {
    it('calls GET module/approvalworkflow/:id and transforms', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getApprovalWorkflowApi('request', 7)
      expect(api.get).toHaveBeenCalledWith('request/approvalworkflow/7')
      expect(result._transformed).toBe('workflow')
    })
  })

  describe('getApprovalWorkflowsApi', () => {
    it('POSTs to module/approvalworkflow/search/byqual with default size 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getApprovalWorkflowsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        'request/approvalworkflow/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('list')
      expect(result.total).toBe(1)
    })

    it('uses passed limit/offset when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApprovalWorkflowsApi({ moduleName: 'request' }, 25, 50)
      expect(api.post.mock.calls[0][2].params).toMatchObject({ offset: 50, size: 25 })
    })

    it('rewrites asset_update moduleName to asset in URL', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApprovalWorkflowsApi({ moduleName: 'asset_update' })
      expect(api.post.mock.calls[0][0]).toBe('asset/approvalworkflow/search/byqual')
    })

    it('includes parentId segment when supplied', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApprovalWorkflowsApi({ moduleName: 'service_catalog', parentId: 12 })
      expect(api.post.mock.calls[0][0]).toBe('service_catalog/12/approvalworkflow/search/byqual')
    })

    it('merges additionalUrlParams into params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApprovalWorkflowsApi({ moduleName: 'asset_update' }, 10, 0, {
        workflowCategory: 'maker_checker',
      })
      expect(api.post.mock.calls[0][2].params).toMatchObject({
        offset: 0,
        size: 10,
        workflowCategory: 'maker_checker',
      })
    })

    it('returns empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getApprovalWorkflowsApi({ moduleName: 'request' })
      expect(result.items).toEqual([])
    })
  })

  describe('updateApprovalWorkflowApi', () => {
    it('PATCHes module/approvalworkflow/:id with transformed payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateApprovalWorkflowApi('request', { id: 4, name: 'A' })
      expect(api.patch).toHaveBeenCalledWith(
        'request/approvalworkflow/4',
        expect.objectContaining({ _forServer: 'workflow' }),
        expect.objectContaining({ message: 'saved_successfully' })
      )
    })

    it('rewrites asset_update model to asset in URL', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateApprovalWorkflowApi('asset_update', { id: 5 })
      expect(api.patch.mock.calls[0][0]).toBe('asset/approvalworkflow/5')
    })
  })

  describe('bulkUpdateApprovalApi', () => {
    it('PATCHes module/approvalworkflow/bulk/update with order map', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateApprovalApi('request', [
        { id: 1, order: 0 },
        { id: 2, order: 1 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        'request/approvalworkflow/bulk/update',
        { 1: { objOrder: 0 }, 2: { objOrder: 1 } },
        expect.objectContaining({ message: 'saved_successfully' })
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes module/approvalworkflow/:id with disable flag and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 9, disabled: false })
      const result = await toggleEnableApi('request', 9, { disabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        'request/approvalworkflow/9',
        { disabled: false },
        expect.objectContaining({ message: 'updated_successfully' })
      )
      expect(result._transformed).toBe('list')
    })
  })

  describe('deleteApprovalWorkflowApi', () => {
    it('DELETEs module/approvalworkflow/:id with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApprovalWorkflowApi('request', 12)
      expect(api.delete).toHaveBeenCalledWith(
        'request/approvalworkflow/12',
        expect.objectContaining({ message: 'deleted_successfully' })
      )
    })
  })

  describe('getApprovalSettingApi', () => {
    it('calls GET /approvalsetting and transforms', async () => {
      api.get.mockResolvedValueOnce({ approvalType: 'unanimous' })
      const result = await getApprovalSettingApi()
      expect(api.get).toHaveBeenCalledWith('/approvalsetting')
      expect(result._transformed).toBe('settings')
    })

    it('uses /cportal/approvalsetting in portal mode', async () => {
      isPortalLogin.mockReturnValue(true)
      api.get.mockResolvedValueOnce({})
      await getApprovalSettingApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/approvalsetting')
    })
  })

  describe('updateApprovalSettingApi', () => {
    it('PATCHes /approvalsetting with transformed payload and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ approvalType: 'majority' })
      const result = await updateApprovalSettingApi({ approvalType: 'majority' })
      expect(api.patch).toHaveBeenCalledWith(
        '/approvalsetting',
        expect.objectContaining({ _forServer: 'settings' }),
        expect.objectContaining({ message: 'updated_successfully' })
      )
      expect(result._transformed).toBe('settings')
    })
  })
})
