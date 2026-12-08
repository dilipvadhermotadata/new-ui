import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
    patch: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}))
vi.mock('@data/advanced-workflow', () => ({
  transformWorkflowForServer: vi.fn((d) => d),
  transformWorkflowForList: vi.fn((d) => d),
  transformWorkflow: vi.fn((d) => d),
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
  getRootTranslator: () => (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k),
}))

import api from '@api'
import { transformAvailableAction } from '@data/advanced-action'
import {
  transformSupportData,
  transformAvailableQualificationInternal,
  transformSupportedNodeActionData,
  getNotificationSupportedDataApi,
  getSupportDataApi,
  getSupportedActionsDataApi,
  getSupportedTriggresDataApi,
  getSupportedQualificationDataApi,
  getSupportNodeActionDataApi,
  getSupportValueReferenceDataApi,
  createWorkflowApi,
  getWorkflowApi,
  getWorkflowExecutionLogApi,
  getWorkflowExecutionLogSearchbyQualApi,
  getWorkflowExecutionLogById,
  getWorkflowExecutionLogDetailApi,
  getWorkflowsApi,
  updateWorkflowApi,
  publishWorkflowApi,
  bulkUpdateWorkflowApi,
  toggleEnableApi,
  deleteWorkflowApi,
  getCrossModuleSupportActionsApi,
  getWorkflowHistoryByUuidApi,
  getWorkflowVersionByUuidAndVersionApi,
  restoreWorkflowVersionApi,
  deleteWorkflowVersionApi,
  getExpressionFunctionsApi,
  validateExpressionApi,
  testExpressionApi,
} from '../advanced-workflow-api'

// The unmappable-action guard warns; keep it out of the reporter (a console log firing
// after teardown surfaces as "Closing rpc while onUserConsoleLog was pending").
const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

describe('advanced-workflow-api', () => {
  describe('transformSupportData', () => {
    it('transforms triggers, qualifications, and actions', () => {
      const data = {
        triggers: [{ id: 1 }],
        qualifications: [{ id: 2 }],
        actions: [{ id: 3 }],
      }
      const result = transformSupportData(data)
      expect(result.triggers).toHaveLength(1)
      expect(result.qualifications).toHaveLength(1)
      expect(result.actions).toHaveLength(1)
    })

    it('handles empty arrays', () => {
      const result = transformSupportData({})
      expect(result.triggers).toEqual([])
      expect(result.qualifications).toEqual([])
      expect(result.actions).toEqual([])
    })
  })

  describe('transformSupportedNodeActionData', () => {
    it('returns empty array for null input', () => {
      expect(transformSupportedNodeActionData(null)).toEqual([])
    })

    it('returns array of tabs', () => {
      const result = transformSupportedNodeActionData({
        actions: { request: ['create'] },
        flows: { if_else: ['condition'] },
      })
      expect(Array.isArray(result)).toBe(true)
      expect(result.map((t) => t.key)).toEqual(['all', 'flows', 'actions'])
    })

    it('does not mutate the response it is given', () => {
      const apiData = { actions: { request: ['create'] }, flows: { if_else: ['condition'] } }
      transformSupportedNodeActionData(apiData)
      expect(apiData.flows).toEqual({ if_else: ['condition'] })
    })

    it('creates all tab with combined categories', () => {
      const result = transformSupportedNodeActionData({
        actions: { request: ['create'] },
        flows: { if_else: ['condition'] },
      })
      const allTab = result.find((t) => t.key === 'all')
      expect(allTab).toBeTruthy()
      expect(allTab.categories.length).toBeGreaterThanOrEqual(2)
    })

    it('adds loop to flows', () => {
      const result = transformSupportedNodeActionData({
        actions: {},
        flows: {},
      })
      const flowsTab = result.find((t) => t.key === 'flows')
      expect(flowsTab.categories.some((c) => c.key === 'loop')).toBe(true)
    })
  })

  describe('transformAvailableQualificationInternal', () => {
    it('sets inputType to dateTime when allowTime is the string "true"', () => {
      const result = transformAvailableQualificationInternal({
        field: { attributes: { allowTime: 'true' } },
      })
      expect(result.inputType).toBe('dateTime')
    })

    it('does NOT set inputType when allowTime is the string "false"', () => {
      const result = transformAvailableQualificationInternal({
        field: { attributes: { allowTime: 'false' } },
      })
      expect(result.inputType).toBeUndefined()
    })

    it('does NOT set inputType when allowTime is boolean true', () => {
      const result = transformAvailableQualificationInternal({
        field: { attributes: { allowTime: true } },
      })
      expect(result.inputType).toBeUndefined()
    })

    it('does NOT set inputType when allowTime is absent', () => {
      const result = transformAvailableQualificationInternal({
        field: { attributes: {} },
      })
      expect(result.inputType).toBeUndefined()
    })

    it('does NOT set inputType when field has no attributes', () => {
      const result = transformAvailableQualificationInternal({ field: {} })
      expect(result.inputType).toBeUndefined()
    })

    it('does NOT set inputType when field is missing entirely', () => {
      const result = transformAvailableQualificationInternal({})
      expect(result.inputType).toBeUndefined()
    })
  })

  // ─── API function tests ──────────────────────────────────────────────────

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getNotificationSupportedDataApi', () => {
    it('calls GET with correct URL', async () => {
      api.get.mockResolvedValue({ actions: [{ fieldName: 'email' }] })
      const result = await getNotificationSupportedDataApi('request', 'send_an_email')
      expect(api.get).toHaveBeenCalledWith('request/send_an_email/notification/supportedData')
    })
  })

  describe('getSupportDataApi', () => {
    it('calls GET without id', async () => {
      api.get.mockResolvedValue({ triggers: [], qualifications: [], actions: [] })
      await getSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/workflow/supportedData')
    })

    it('calls GET with id', async () => {
      api.get.mockResolvedValue({ triggers: [], qualifications: [], actions: [] })
      await getSupportDataApi('request', 123)
      expect(api.get).toHaveBeenCalledWith('request/123/workflow/supportedData')
    })
  })

  describe('getSupportedActionsDataApi', () => {
    it('calls GET and transforms actions', async () => {
      api.get.mockResolvedValue({ actions: [{ id: 1 }] })
      const result = await getSupportedActionsDataApi('request')
      expect(api.get).toHaveBeenCalledWith(
        'request/workflow/action/supportedData',
        expect.any(Object)
      )
      expect(result).toHaveLength(1)
    })

    it('includes assetCiTypeId param', async () => {
      api.get.mockResolvedValue({ actions: [] })
      await getSupportedActionsDataApi('request', 5, 10)
      expect(api.get).toHaveBeenCalledWith('request/5/workflow/action/supportedData', {
        params: { assetCiTypeId: 10 },
      })
    })

    it('handles null actions', async () => {
      api.get.mockResolvedValue({})
      const result = await getSupportedActionsDataApi('request')
      expect(result).toEqual([])
    })

    describe('unmappable action types', () => {
      // clearAllMocks keeps implementations, so restore the pass-through default or
      // these throwing stubs bleed into every later test in the file.
      afterEach(() => {
        transformAvailableAction.mockImplementation((d) => d)
        warnSpy.mockClear()
      })

      it('drops an action the client cannot map instead of rejecting the category', async () => {
        // The caller caches {} on rejection, so one unknown type used to blank out every
        // other action in the category (create_announcement disappeared with it).
        transformAvailableAction.mockImplementation((a) => {
          if (a.type === 'UnknownActionRest') throw new Error(`${a.type} is not supported`)
          return a
        })
        api.get.mockResolvedValue({
          actions: [{ type: 'AnnouncementActionRest' }, { type: 'UnknownActionRest' }],
        })

        const result = await getSupportedActionsDataApi('request')

        expect(result).toEqual([{ type: 'AnnouncementActionRest' }])
      })

      it('returns an empty list rather than rejecting when every action is unmappable', async () => {
        transformAvailableAction.mockImplementation(() => {
          throw new Error('not supported')
        })
        api.get.mockResolvedValue({ actions: [{ type: 'UnknownActionRest' }] })

        await expect(getSupportedActionsDataApi('request')).resolves.toEqual([])
      })
    })
  })

  describe('getSupportedTriggresDataApi', () => {
    it('calls GET and transforms triggers', async () => {
      api.get.mockResolvedValue({ triggers: [{ id: 1 }] })
      const result = await getSupportedTriggresDataApi('request')
      expect(result).toHaveLength(1)
    })

    it('handles null triggers', async () => {
      api.get.mockResolvedValue({})
      const result = await getSupportedTriggresDataApi('request')
      expect(result).toEqual([])
    })
  })

  describe('getSupportedQualificationDataApi', () => {
    it('calls GET and transforms qualifications', async () => {
      api.get.mockResolvedValue({ qualifications: [{ id: 1 }] })
      const result = await getSupportedQualificationDataApi('request')
      expect(result).toHaveLength(1)
    })

    it('passes extra params', async () => {
      api.get.mockResolvedValue({ qualifications: [] })
      await getSupportedQualificationDataApi('request', 5, { extra: true })
      expect(api.get).toHaveBeenCalledWith('request/5/workflow/qualification/supportedData', {
        params: { extra: true },
      })
    })
  })

  describe('getSupportNodeActionDataApi', () => {
    it('calls GET with correct URL', async () => {
      api.get.mockResolvedValue({})
      await getSupportNodeActionDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/workflow/node-action/supportedData')
    })
  })

  describe('getSupportValueReferenceDataApi', () => {
    it('calls GET with params', async () => {
      api.get.mockResolvedValue({ models: {} })
      await getSupportValueReferenceDataApi({ typeId: 5 })
      expect(api.get).toHaveBeenCalledWith('workflow/value/reference/supportedData', {
        params: { typeId: 5 },
      })
    })

    it('transforms qualifications inside models', async () => {
      api.get.mockResolvedValue({
        models: {
          request: {
            qualifications: [{ id: 1, referenceTo: 'problem' }],
          },
        },
      })
      const result = await getSupportValueReferenceDataApi()
      expect(result.models.request.qualifications).toHaveLength(1)
      expect(result.models.request.qualifications[0].referenceTo).toBe('problem')
    })

    it('handles no models', async () => {
      api.get.mockResolvedValue({ someOtherKey: true })
      const result = await getSupportValueReferenceDataApi()
      expect(result.someOtherKey).toBe(true)
    })
  })

  describe('createWorkflowApi', () => {
    it('calls POST with workflow data', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createWorkflowApi('request', { name: 'Test' })
      expect(api.post).toHaveBeenCalledWith(
        'request/workflow',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('includes parentId in URL when present', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createWorkflowApi('request', { name: 'Test', parentId: 5 })
      expect(api.post).toHaveBeenCalledWith(
        'request/5/workflow',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getWorkflowApi', () => {
    it('calls GET and transforms result', async () => {
      api.get.mockResolvedValue({ id: 1, name: 'WF' })
      const result = await getWorkflowApi('request', 1)
      expect(api.get).toHaveBeenCalledWith('request/workflow/1')
    })
  })

  describe('getWorkflowExecutionLogApi', () => {
    it('calls GET with pagination params', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWorkflowExecutionLogApi('request', 'uuid-1', {}, 10, 0, '-startTime')
      expect(api.get).toHaveBeenCalledWith('/request/workflow-instance/by-uuid/uuid-1', {
        params: { offset: 0, size: 10, sort_by: '-startTime' },
      })
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses defaults for missing limit/offset', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWorkflowExecutionLogApi('request', 'uuid-1')
      expect(api.get).toHaveBeenCalledWith('/request/workflow-instance/by-uuid/uuid-1', {
        params: { offset: 0, size: 1000 },
      })
    })
  })

  describe('getWorkflowExecutionLogSearchbyQualApi', () => {
    it('calls POST with search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWorkflowExecutionLogSearchbyQualApi(
        'request',
        { quals: [{ field: 'status' }] },
        10,
        5,
        '-endTime'
      )
      expect(api.post).toHaveBeenCalledWith(
        '/request/workflow-instance/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 5, size: 10, sort_by: '-endTime' } })
      )
      expect(result.items).toHaveLength(1)
    })

    it('handles empty quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWorkflowExecutionLogSearchbyQualApi('request', {})
      expect(api.post).toHaveBeenCalledWith(
        '/request/workflow-instance/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })
  })

  describe('getWorkflowExecutionLogById', () => {
    it('calls GET and transforms result', async () => {
      api.get.mockResolvedValue({ id: 5 })
      const result = await getWorkflowExecutionLogById('request', 5)
      expect(api.get).toHaveBeenCalledWith('/request/workflow-instance/5')
    })
  })

  describe('getWorkflowExecutionLogDetailApi', () => {
    it('calls POST with qualification filters', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }] })
      const result = await getWorkflowExecutionLogDetailApi({ id: 10 })
      expect(api.post).toHaveBeenCalledWith(
        '/nodeexecutionhistory/search/byqual?size=1000',
        expect.any(Object),
        expect.objectContaining({ params: { sort_by: '-endTime' } })
      )
      expect(result.items).toHaveLength(1)
    })

    it('builds qualifications from name filter', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getWorkflowExecutionLogDetailApi({ name: 'test' })
      expect(api.post).toHaveBeenCalled()
    })

    it('builds qualifications from filterType filter', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getWorkflowExecutionLogDetailApi({ filterType: 'enabled' })
      expect(api.post).toHaveBeenCalled()
    })

    it('builds qualifications from onlyParentNode filter', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getWorkflowExecutionLogDetailApi({ onlyParentNode: true })
      expect(api.post).toHaveBeenCalled()
    })

    it('builds qualifications from quals array', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await getWorkflowExecutionLogDetailApi({ quals: [{ field: 'status' }] })
      expect(api.post).toHaveBeenCalled()
    })
  })

  describe('getWorkflowsApi', () => {
    it('calls POST with module name and pagination', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWorkflowsApi({ moduleName: 'request' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/request/workflow/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 }, notify: false })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('includes parentId in URL when present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request', parentId: 5 })
      expect(api.post).toHaveBeenCalledWith(
        '/request/5/workflow/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses default limit 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWorkflowsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })
  })

  describe('updateWorkflowApi', () => {
    it('calls PATCH with workflow data', async () => {
      api.patch.mockResolvedValue({})
      await updateWorkflowApi('request', { id: 1, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'request/workflow/1',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('publishWorkflowApi', () => {
    it('calls PATCH and shows success toast', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      const { successToast } = await import('@motadata/ui')
      const result = await publishWorkflowApi('request', { id: 1, name: 'Pub' })
      expect(api.patch).toHaveBeenCalledWith('request/workflow/1', expect.any(Object), {
        notify: false,
      })
      expect(successToast).toHaveBeenCalled()
    })

    it('notifies and rejects with the original error', async () => {
      const serverError = { response: { data: { userMessage: 'fail' } } }
      api.patch.mockRejectedValue(serverError)

      // Rejecting with the error itself (not the notification helper's undefined
      // return) is what lets callers see why publishing failed.
      await expect(publishWorkflowApi('request', { id: 1 })).rejects.toBe(serverError)

      const { errorNotification } = await import('@motadata/ui')
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'fail' })
      )
    })
  })

  describe('bulkUpdateWorkflowApi', () => {
    it('calls PATCH with bulk payload', async () => {
      api.patch.mockResolvedValue({})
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
    it('calls PATCH and transforms result', async () => {
      api.patch.mockResolvedValue({ id: 1, disabled: false })
      const result = await toggleEnableApi('request', 1, { disabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        'request/workflow/1',
        { disabled: false },
        expect.any(Object)
      )
    })
  })

  describe('deleteWorkflowApi', () => {
    it('calls DELETE', async () => {
      api.delete.mockResolvedValue({})
      await deleteWorkflowApi('request', 1)
      expect(api.delete).toHaveBeenCalledWith('request/workflow/1', expect.any(Object))
    })
  })

  describe('getCrossModuleSupportActionsApi', () => {
    it('calls GET and transforms actions', async () => {
      api.get.mockResolvedValue([{ id: 1 }])
      const result = await getCrossModuleSupportActionsApi('request', 5, 'create')
      expect(api.get).toHaveBeenCalledWith('request/5/crossmodule/workflow/actions/create')
      expect(result.actions).toHaveLength(1)
    })

    it('handles null data', async () => {
      api.get.mockResolvedValue(null)
      const result = await getCrossModuleSupportActionsApi('request', null, 'update')
      expect(result.actions).toEqual([])
    })
  })

  describe('getWorkflowHistoryByUuidApi', () => {
    it('calls GET with pagination', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWorkflowHistoryByUuidApi('request', 'uuid-1', 10, 0)
      expect(api.get).toHaveBeenCalledWith('/request/workflow-history-list/by-uuid/uuid-1', {
        params: { offset: 0, size: 10 },
        notify: false,
      })
      expect(result.items).toHaveLength(1)
    })
  })

  describe('getWorkflowVersionByUuidAndVersionApi', () => {
    it('calls GET and transforms result', async () => {
      api.get.mockResolvedValue({ id: 1 })
      await getWorkflowVersionByUuidAndVersionApi('request', 'uuid-1', 2)
      expect(api.get).toHaveBeenCalledWith('/request/workflow-history/uuid-1/2')
    })
  })

  describe('restoreWorkflowVersionApi', () => {
    it('calls PATCH to restore version', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      await restoreWorkflowVersionApi({ moduleName: 'request', uuid: 'uuid-1' }, 3)
      expect(api.patch).toHaveBeenCalledWith(
        'request/workflow-history/restore/uuid-1/3',
        {},
        expect.any(Object)
      )
    })
  })

  describe('deleteWorkflowVersionApi', () => {
    it('calls DELETE with version', async () => {
      api.delete.mockResolvedValue({})
      await deleteWorkflowVersionApi('request', 'uuid-1', 2)
      expect(api.delete).toHaveBeenCalledWith(
        '/request/workflow-history/delete/uuid-1/2',
        expect.any(Object)
      )
    })
  })

  describe('getExpressionFunctionsApi', () => {
    it('calls GET and transforms result', async () => {
      api.get.mockResolvedValue({ functions: [] })
      await getExpressionFunctionsApi()
      expect(api.get).toHaveBeenCalledWith('workflow/expression/supported-data', { notify: false })
    })
  })

  describe('validateExpressionApi', () => {
    it('calls POST with expression and output type, without a notification', async () => {
      api.post.mockResolvedValue({ valid: true, returnType: 'string' })
      const result = await validateExpressionApi('#len("a")', 'integer')
      expect(api.post).toHaveBeenCalledWith(
        'workflow/expression/validate',
        { expression: '#len("a")', outputType: 'integer' },
        { notify: false }
      )
      expect(result).toEqual({ valid: true, returnType: 'string' })
    })
  })

  describe('testExpressionApi', () => {
    it('calls POST with expression and variables', async () => {
      api.post.mockResolvedValue({ result: 'ok' })
      await testExpressionApi('1+1', { x: 1 })
      expect(api.post).toHaveBeenCalledWith(
        'workflow/test/expression',
        { expression: '1+1', variables: { x: 1 } },
        { notify: false }
      )
    })
  })
})
