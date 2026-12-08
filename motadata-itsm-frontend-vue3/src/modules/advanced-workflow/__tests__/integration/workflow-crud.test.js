import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({ objectList: [], totalCount: 0 })),
    patch: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}))
vi.mock('@data/advanced-workflow', () => ({
  transformWorkflowForServer: vi.fn((d) => d),
  transformWorkflowForList: vi.fn((d) => ({ ...d, transformed: true })),
  transformWorkflow: vi.fn((d) => ({ ...d, transformed: true })),
  transformWorkflowHistory: vi.fn((d) => d),
  transformWorkFlowExecutionLog: vi.fn((d) => d),
  transformWorkFlowExecutionLogDetail: vi.fn((d) => d),
  tranformNotificationSupportedData: vi.fn((d) => d),
  transformExpressionFunctions: vi.fn((d) => d),
}))
vi.mock('@data/workflow', () => ({
  transformAvailableTrigger: vi.fn((d) => d),
}))
vi.mock('@data/qualification', () => ({
  transformAvailableQualification: vi.fn((d) => d),
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildUnaryQualificationStructure: vi.fn((...args) => ({ args })),
}))
vi.mock('@data/advanced-action', () => ({
  transformAvailableAction: vi.fn((d) => d),
}))
vi.mock('@motadata/ui', () => ({
  errorNotification: vi.fn(),
  successToast: vi.fn(),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k, opts) => k,
}))

import api from '@api'
import {
  createWorkflowApi,
  getWorkflowApi,
  updateWorkflowApi,
  deleteWorkflowApi,
  getWorkflowsApi,
  toggleEnableApi,
} from '../../advanced-workflow-api'

describe('Advanced Workflow CRUD Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createWorkflowApi', () => {
    it('posts to the correct endpoint', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createWorkflowApi('request', { name: 'Test WF' })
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

  describe('deleteWorkflowApi', () => {
    it('deletes the workflow', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteWorkflowApi('request', 10)
      expect(api.delete).toHaveBeenCalledWith(
        'request/workflow/10',
        expect.any(Object)
      )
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
  })

  describe('toggleEnableApi', () => {
    it('patches and transforms the result', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, disabled: false })
      const result = await toggleEnableApi('request', 1, { disabled: false })
      expect(result.transformed).toBe(true)
    })
  })
})
