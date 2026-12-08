import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.fn().mockResolvedValue({})
const mockPost = vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 })
const mockPatch = vi.fn().mockResolvedValue({})
const mockDelete = vi.fn().mockResolvedValue({})

vi.mock('@/api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
    patch: (...args) => mockPatch(...args),
    delete: (...args) => mockDelete(...args),
  },
}))

vi.mock('@/data/conversation', () => ({
  transformSolutionForServer: vi.fn((d) => ({ solution: d })),
  transformDiagnosisForServer: vi.fn((d) => ({ diagnosis: d })),
  transformSolution: vi.fn((d) => d.solution || {}),
  transformDiagnosis: vi.fn((d) => d.diagnosis || {}),
  transformConversationForServer: vi.fn((d) => d),
  transformConversation: vi.fn((d) => d),
  transformWorkUnit: vi.fn((d, key) => d[key] || {}),
  transformConclusion: vi.fn((d) => d.conclusion || {}),
  transformConclusionForServer: vi.fn((d) => ({ conclusion: d })),
  transformWorkUnitForServer: vi.fn((d, key) => ({ [key]: d })),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

const mockBuildFlat = vi.fn((arr) => arr)
const mockBuildRelational = vi.fn(
  (field, op, value, type) => ({ field, op, value, type })
)
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (...args) => mockBuildFlat(...args),
  buildRelationalQualificationStructure: (...args) => mockBuildRelational(...args),
}))

let portalLoginValue = false
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => portalLoginValue),
}))

import {
  getWorkApi,
  updateSolutionApi,
  updateConclusionApi,
  updateWorkApi,
  updateDiagnosisApi,
  addConversationApi,
  getConversationsApi,
  updateConversationApi,
  deleteConversationApi,
  getDefaultOutgoingEmailApi,
  getConversationApi,
} from '../api'

describe('conversation/api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGet.mockResolvedValue({})
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    mockPatch.mockResolvedValue({})
    mockDelete.mockResolvedValue({})
    portalLoginValue = false
  })

  describe('getWorkApi', () => {
    it('calls GET with correct URL', async () => {
      mockGet.mockResolvedValue({ solution: { text: 'sol' } })
      const result = await getWorkApi('request', 1, false)
      expect(mockGet).toHaveBeenCalledWith('/request/1/work')
      expect(result).toHaveProperty('solution')
      expect(result).toHaveProperty('diagnosis')
      expect(result).toHaveProperty('rootCause')
    })

    it('uses /cportal prefix when isPublic is true', async () => {
      mockGet.mockResolvedValue({})
      await getWorkApi('request', 1, true)
      expect(mockGet).toHaveBeenCalledWith('/cportal/request/1/work')
    })

    it('returns all work unit types', async () => {
      mockGet.mockResolvedValue({
        solution: { text: 's' },
        conclusion: { text: 'c' },
        diagnosis: { text: 'd' },
        rootCause: { text: 'rc' },
        symptomps: { text: 'sy' },
        impact: { text: 'im' },
        workaround: { text: 'wa' },
        backoutPlan: { text: 'bp' },
        rolloutPlan: { text: 'rp' },
        buildPlan: { text: 'bpl' },
        testPlan: { text: 'tp' },
      })
      const result = await getWorkApi('change', 5, false)
      expect(result).toHaveProperty('solution')
      expect(result).toHaveProperty('conclusion')
      expect(result).toHaveProperty('diagnosis')
      expect(result).toHaveProperty('rootCause')
      expect(result).toHaveProperty('symptomps')
      expect(result).toHaveProperty('impact')
      expect(result).toHaveProperty('workaround')
      expect(result).toHaveProperty('backoutPlan')
      expect(result).toHaveProperty('rolloutPlan')
      expect(result).toHaveProperty('buildPlan')
      expect(result).toHaveProperty('testPlan')
    })

    it('works with different module names', async () => {
      mockGet.mockResolvedValue({})
      await getWorkApi('problem', 42, false)
      expect(mockGet).toHaveBeenCalledWith('/problem/42/work')
    })
  })

  describe('updateSolutionApi', () => {
    it('calls PATCH with correct URL and transforms response', async () => {
      mockPatch.mockResolvedValue({ solution: { text: 'updated' } })
      const result = await updateSolutionApi('request', 1, { text: 'sol' })
      expect(mockPatch).toHaveBeenCalledWith(
        'request/1/work',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toHaveProperty('solution')
    })

    it('returns all expected work unit types', async () => {
      mockPatch.mockResolvedValue({ solution: { text: 'updated' } })
      const result = await updateSolutionApi('request', 1, { text: 'sol' })
      expect(result).toHaveProperty('solution')
      expect(result).toHaveProperty('conclusion')
      expect(result).toHaveProperty('diagnosis')
      expect(result).toHaveProperty('rootCause')
      expect(result).toHaveProperty('symptomps')
      expect(result).toHaveProperty('impact')
      expect(result).toHaveProperty('workaround')
      expect(result).toHaveProperty('backoutPlan')
      expect(result).toHaveProperty('rolloutPlan')
    })
  })

  describe('updateConclusionApi', () => {
    it('calls PATCH with correct URL', async () => {
      mockPatch.mockResolvedValue({})
      await updateConclusionApi('request', 1, { text: 'conc' })
      expect(mockPatch).toHaveBeenCalledWith(
        'request/1/work',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns all expected work unit types', async () => {
      mockPatch.mockResolvedValue({})
      const result = await updateConclusionApi('change', 2, { text: 'done' })
      expect(result).toHaveProperty('solution')
      expect(result).toHaveProperty('conclusion')
      expect(result).toHaveProperty('diagnosis')
    })
  })

  describe('updateWorkApi', () => {
    it('calls PATCH with propKey', async () => {
      mockPatch.mockResolvedValue({})
      await updateWorkApi('request', 1, { text: 'work' }, 'rootCause')
      expect(mockPatch).toHaveBeenCalledWith(
        'request/1/work',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns all expected work unit types including buildPlan and testPlan', async () => {
      mockPatch.mockResolvedValue({})
      const result = await updateWorkApi('change', 1, { text: 'plan' }, 'buildPlan')
      expect(result).toHaveProperty('buildPlan')
      expect(result).toHaveProperty('testPlan')
      expect(result).toHaveProperty('solution')
    })
  })

  describe('updateDiagnosisApi', () => {
    it('calls PATCH with correct URL', async () => {
      mockPatch.mockResolvedValue({})
      await updateDiagnosisApi('request', 1, { text: 'diag' })
      expect(mockPatch).toHaveBeenCalledWith(
        'request/1/work',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns workAround key (note the different casing)', async () => {
      mockPatch.mockResolvedValue({})
      const result = await updateDiagnosisApi('problem', 3, { text: 'diag' })
      // updateDiagnosisApi returns 'workAround' (camelCase), not 'workaround'
      expect(result).toHaveProperty('workAround')
    })
  })

  describe('addConversationApi', () => {
    it('calls POST with correct URL', async () => {
      mockPost.mockResolvedValue({ id: 1 })
      await addConversationApi('request', 1, { name: 'note', text: 'hello' })
      expect(mockPost).toHaveBeenCalledWith(
        '/request/1/conversation',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      mockPost.mockResolvedValue({ id: 1 })
      await addConversationApi('request', 1, { name: 'note', text: 'hello' })
      expect(mockPost).toHaveBeenCalledWith(
        '/cportal/request/1/conversation',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      mockPost.mockResolvedValue({ id: 1, text: 'response' })
      const result = await addConversationApi('request', 1, { name: 'note', text: 'hello' })
      expect(result).toEqual({ id: 1, text: 'response' })
    })
  })

  describe('getConversationsApi', () => {
    it('calls POST search with qualification', async () => {
      mockPost.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getConversationsApi('request', 1, {}, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/request/1/conversation/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 10, offset: 0 }),
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default limit and offset', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1)
      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1)
      expect(mockPost).toHaveBeenCalledWith(
        '/cportal/request/1/conversation/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('builds conversationType qualification when provided', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, { conversationType: 'note' })
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'request.conversation.conversationType',
        'equal',
        'note',
        'enum'
      )
    })

    it('builds keyword search qualification when provided', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, { keyword: 'test' })
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'request.conversation.details',
        'contains',
        'test',
        'string'
      )
    })

    it('builds createdById qualification when provided', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, { createdById: 42 })
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'request.conversation.createdById',
        'equal',
        42,
        'long'
      )
    })

    it('adds requestor_to_technician qualifier for technician_to_requester type', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, { conversationType: 'technician_to_requester' })
      // Should build both the conversationType qual AND the additional additionQual
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'request.conversation.conversationType',
        'equal',
        'technician_to_requester',
        'enum'
      )
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'request.conversation.conversationType',
        'equal',
        'requestor_to_technician',
        'enum'
      )
    })

    it('includes sortBy param when provided', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, { sortBy: 'createdDate' })
      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'createdDate' }),
        })
      )
    })

    it('does not include sortBy when not provided', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, {})
      const callArgs = mockPost.mock.calls[0][2]
      expect(callArgs.params).not.toHaveProperty('sort_by')
    })

    it('handles null objectList in response', async () => {
      mockPost.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getConversationsApi('request', 1)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('combines multiple filters', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getConversationsApi('request', 1, {
        conversationType: 'note',
        keyword: 'search',
        createdById: 5,
      })
      expect(mockBuildRelational).toHaveBeenCalledTimes(3)
      expect(mockBuildFlat).toHaveBeenCalledTimes(1)
    })
  })

  describe('updateConversationApi', () => {
    it('calls PATCH with conversation id', async () => {
      mockPatch.mockResolvedValue({ id: 5 })
      await updateConversationApi('request', 1, { id: 5, name: 'note' })
      expect(mockPatch).toHaveBeenCalledWith(
        '/conversation/5',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      mockPatch.mockResolvedValue({ id: 5 })
      await updateConversationApi('request', 1, { id: 5, name: 'note' })
      expect(mockPatch).toHaveBeenCalledWith(
        '/cportal/conversation/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      mockPatch.mockResolvedValue({ id: 5, text: 'updated' })
      const result = await updateConversationApi('request', 1, { id: 5, name: 'note' })
      expect(result).toEqual({ id: 5, text: 'updated' })
    })
  })

  describe('deleteConversationApi', () => {
    it('calls DELETE with conversation id', async () => {
      await deleteConversationApi({ id: 5, type: 'note' })
      expect(mockDelete).toHaveBeenCalledWith(
        '/conversation/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      await deleteConversationApi({ id: 5, type: 'note' })
      expect(mockDelete).toHaveBeenCalledWith(
        '/cportal/conversation/5',
        expect.any(Object)
      )
    })
  })

  describe('getDefaultOutgoingEmailApi', () => {
    it('calls GET with correct URL', async () => {
      await getDefaultOutgoingEmailApi('request', 1)
      expect(mockGet).toHaveBeenCalledWith('/email/outgoing/rule/request/1')
    })

    it('works with different models', async () => {
      await getDefaultOutgoingEmailApi('problem', 42)
      expect(mockGet).toHaveBeenCalledWith('/email/outgoing/rule/problem/42')
    })
  })

  describe('getConversationApi', () => {
    it('calls GET with conversation id and transforms', async () => {
      mockGet.mockResolvedValue({ id: 10 })
      await getConversationApi(10)
      expect(mockGet).toHaveBeenCalledWith('conversation/10/')
    })

    it('transforms the response', async () => {
      mockGet.mockResolvedValue({ id: 10, text: 'conv' })
      const result = await getConversationApi(10)
      expect(result).toEqual({ id: 10, text: 'conv' })
    })
  })
})
