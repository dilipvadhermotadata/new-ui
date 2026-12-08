import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))
vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
  transformWorkflowForServer: vi.fn((d) => d),
  transformWorkflowForList: vi.fn((d) => ({ ...d, transformed: true })),
  transformWorkflow: vi.fn((d) => ({ ...d, transformed: true })),
}))
vi.mock('@/data/action', () => ({
  transformAvailableAction: vi.fn((d) => ({ ...d, actionTransformed: true })),
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

import api from '@/api'
import { isPortalLogin } from '@/utils/auth'
import {
  getSupportDataApi,
  getListingSupportDataApi,
  createWorkflowApi,
  getWorkflowApi,
  getWorkflowsApi,
  updateWorkflowApi,
  bulkUpdateWorkflowApi,
  toggleEnableApi,
  deleteWorkflowApi,
  getCrossModuleSupportActionsApi,
} from '../workflow-api'

describe('workflow-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('calls GET with correct endpoint', async () => {
      api.get.mockResolvedValueOnce({ triggers: [] })
      await getSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/workflow/supportedData')
    })

    it('includes id in URL when provided', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('request/5/workflow/supportedData')
    })
  })

  describe('createWorkflowApi', () => {
    it('posts to the correct endpoint', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createWorkflowApi('request', { name: 'Test' })
      expect(api.post).toHaveBeenCalledWith(
        'request/workflow',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes parentId in URL when provided', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createWorkflowApi('request', { name: 'Test', parentId: 42 })
      expect(api.post).toHaveBeenCalledWith(
        'request/42/workflow',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getWorkflowApi', () => {
    it('fetches and transforms a single workflow', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'WF' })
      const result = await getWorkflowApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('request/workflow/5')
      expect(result.transformed).toBe(true)
    })
  })

  describe('getWorkflowsApi', () => {
    it('posts search query and returns items', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getWorkflowsApi({ moduleName: 'request' }, 10, 0)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getWorkflowsApi({ moduleName: 'request' }, 10, 0)
      expect(result.items).toHaveLength(0)
    })
  })

  describe('updateWorkflowApi', () => {
    it('patches the workflow', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateWorkflowApi('request', { id: 10, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'request/workflow/10',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('bulkUpdateWorkflowApi', () => {
    it('sends bulk update payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateWorkflowApi('request', [
        { id: 1, order: 0 },
        { id: 2, order: 1 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        'request/workflow/bulk/update',
        { 1: { objOrder: 0 }, 2: { objOrder: 1 } },
        expect.any(Object)
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('patches and transforms the result', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, disabled: false })
      const result = await toggleEnableApi('request', 1, { disabled: false })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteWorkflowApi', () => {
    it('deletes the workflow', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteWorkflowApi('request', 10)
      expect(api.delete).toHaveBeenCalledWith('request/workflow/10', expect.any(Object))
    })
  })

  describe('getCrossModuleSupportActionsApi', () => {
    it('fetches cross-module actions', async () => {
      api.get.mockResolvedValueOnce([{ type: 'action1' }])
      const result = await getCrossModuleSupportActionsApi('request', 5, 'create')
      expect(api.get).toHaveBeenCalledWith('request/5/crossmodule/workflow/actions/create')
      expect(result.actions).toHaveLength(1)
      expect(result.actions[0].actionTransformed).toBe(true)
    })

    it('handles null response', async () => {
      api.get.mockResolvedValueOnce(null)
      const result = await getCrossModuleSupportActionsApi('request', null, 'create')
      expect(result.actions).toHaveLength(0)
    })
  })

  describe('getWorkflowsApi - buildQualifications', () => {
    it('builds qualification for name filter', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request', name: 'test' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'test',
        'string',
        'db'
      )
    })

    it('builds qualification for filterType enabled', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request', filterType: 'enabled' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('builds qualification for filterType disabled', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request', filterType: 'disabled' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('includes parentId in URL when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request', parentId: 42 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/request/42/workflow/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses default limit 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request' }, undefined, undefined)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('builds no qualifications when no factors provided', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      buildRelationalQualificationStructure.mockClear()
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request' }, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    })

    it('transforms each item in objectList', async () => {
      const { transformWorkflowForList } = await import('@/data/workflow')
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getWorkflowsApi({ moduleName: 'request' }, 10, 0)
      expect(result.items).toHaveLength(2)
      expect(transformWorkflowForList).toHaveBeenCalled()
    })
  })

  describe('getListingSupportDataApi', () => {
    it('gets model/listing/supportedData for technicians', async () => {
      await getListingSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/listing/supportedData')
    })

    it('gets /cportal/model/listing/supportedData on the support portal', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      await getListingSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('/cportal/request/listing/supportedData')
    })
  })
})
