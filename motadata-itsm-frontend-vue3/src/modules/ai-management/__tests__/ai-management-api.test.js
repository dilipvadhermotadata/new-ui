import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, opts) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'BatchQualificationRest', quals })),
  buildRelationalQualificationStructure: vi.fn((...args) => ({
    type: 'RelationalQualificationRest',
    args,
  })),
}))
vi.mock('@/data/ai-management', () => ({
  transformAiModel: vi.fn((d) => ({ ...d, transformed: true })),
  transformAiModelForServer: vi.fn((d) => ({ ...d, forServer: true })),
  transformAiSimilarity: vi.fn((d) => ({ ...d, simTransformed: true })),
  transformAiSimilarityForServer: vi.fn((d) => ({ ...d, simForServer: true })),
  transformEmbeddingHistory: vi.fn((d) => ({ ...d, embTransformed: true })),
  transformSummary: vi.fn((d) => ({ ...d, summaryTransformed: true })),
  transformAiAgentVersionHistory: vi.fn((d) => (d ? { ...d, vhTransformed: true } : null)),
  transformPiiSupportedData: vi.fn((d) => d),
  transformAiGovernanceConfig: vi.fn((d) => ({ ...d, govTransformed: true })),
  transformAiGovernanceConfigForServer: vi.fn((d) => ({ ...d, govForServer: true })),
  transformAiFolder: vi.fn((d) => ({ ...d, folderTransformed: true })),
  transformAiFolderForServer: vi.fn((d) => ({ ...d, folderForServer: true })),
  transformAiKnowledgeSet: vi.fn((d) => ({ ...d, ksTransformed: true })),
  transformAiKnowledgeSetForServer: vi.fn((d) => ({ ...d, ksForServer: true })),
  transformAiKnowledgeSource: vi.fn((d) => ({ ...d, srcTransformed: true })),
  transformAiKnowledgeSourceForServer: vi.fn((d) => d),
  transformAddAiKnowledgeSourceForServer: vi.fn((d) => d),
  transformAiKnowledgeSetTree: vi.fn((d) => d),
  transformAiKnowledgeChunk: vi.fn((d) => d),
  transformGroupedSearchResults: vi.fn((d) => d),
  transformAiDashboardData: vi.fn((d) => ({ ...d, dashTransformed: true })),
  transformQualificationOption: vi.fn((d) => ({ ...d, qualOptTransformed: true })),
  transformAiStudioToolsSupportedData: vi.fn((d) => d),
}))
vi.mock('@/constants', () => ({
  default: {
    AI_AGENT: 'ai_agent',
    AI_STUDIO: 'ai_studio',
    AI_KNOWLEDGE_SET: 'ai_knowledge_set',
    AI_KNOWLEDGE_SET_FOLDER: 'ai_knowledge_set_folder',
    AI_SUMMARIZER: 'ai_summarizer',
    AI_SENTIMENT_ANALYSIS: 'ai_sentiment_analysis',
    AI_TONE_ENHANCER: 'ai_tone_enhancer',
    AI_RESPONSE_GENERATOR: 'ai_response_generator',
    AI_SOLUTION_ASSISTANT: 'ai_solution_assistant',
    AI_SIMILARITY: 'ai_similarity',
  },
}))
vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  token: vi.fn(() => 'mock-token'),
}))
vi.mock('lodash/omit', () => ({
  default: vi.fn((obj, keys) => {
    const result = { ...obj }
    keys.forEach((k) => delete result[k])
    return result
  }),
}))

import api from '@/api'
import {
  getAiModelsListApi,
  getAgentsListApi,
  getSupportedDataApi,
  getAiStudioToolsSupportedDataApi,
  getSimilaryConfigParametersApi,
  getSimilarityConfigApi,
  updateAiModelApi,
  updateSimilarityConfigApi,
  toggleSimilarityConfigApi,
  toggleAiModelApi,
  deleteAiModelApi,
  createAiModelApi,
  cloneAiAgentApi,
  getAiModelApi,
  regenerateEmbeddingsApi,
  isProcessRunningApi,
  getEmbedingHistoryApi,
  getSummaryApi,
  runSummarizerApi,
  deleteSummaryApi,
  updateSummaryApi,
  runResponseGeneratorApi,
  runSolutionAssistantApi,
  runAiToneEnhancerApi,
  retrySentimentApi,
  retrySentimentReasonApi,
  getAiAgentVersionHistoryApi,
  getAiAgentVersionViewApi,
  restoreAiAgentVersionApi,
  bulkDeleteApi,
  bulkRestoreApi,
  getQualificationFilterOptionsApi,
  getAiDashboardDataApi,
  getAiGovernanceConfigApi,
  updateAiGovernanceConfigApi,
  createAiFolderApi,
  getAiFoldersApi,
  getAiFolderApi,
  updateAiFolderApi,
  deleteAiFolderApi,
  createAiKnowledgeSetApi,
  getAiKnowledgeSetApi,
  updateAiKnowledgeSetApi,
  deleteAiKnowledgeSetApi,
  getAiKnowledgeSourcesApi,
  addAiKnowledgeSourceApi,
  getAiKnowledgeSetsApi,
  updateSimilarityConfiParametergApi,
  getPiiSupportedDataApi,
  uploadAvatarFileApi,
  bulkCreateAiKnowledgeSourceApi,
  crawlStagedApi,
  getAiKnowledgeSetTreeApi,
  getAiKnowledgeChunksApi,
  recrawlAiKnowledgeApi,
  retryAiKnowledgeApi,
  getWebsitePagesApi,
  processStagedPagesApi,
  updateAiKnowledgeApi,
  removeKbArticlesFromAiKnowledgeApi,
  addKbArticlesToAiKnowledgeSetApi,
  getAiKnowledgeApi,
  deleteAiKnowledgeApi,
  bulkDeleteAiKnowledgeApi,
  searchAiKnowledgeSetApi,
  createAiKnowledgeScheduleApi,
  updateAiKnowledgeScheduleApi,
  getAiKnowledgeScheduleApi,
  deleteAiKnowledgeScheduleApi,
  buildSecureImageUrl,
  getMyAgentsApi,
  getMyTeamsApi,
  getCportalMyTeamsApi,
} from '@/modules/ai-management/ai-management-api'

describe('ai-management-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAiModelsListApi', () => {
    it('calls post with correct URL and transforms response', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAiModelsListApi('ai_agent', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'ai-model/ai_agent/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0].transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('builds qualifications from filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAiModelsListApi('ai_agent', { name: 'test', enabled: true }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })
  })

  describe('getAgentsListApi', () => {
    it('calls with empty payload when no qualDetails', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAgentsListApi('ai_agent', null, 10, 0)
      expect(result.items).toHaveLength(1)
    })
  })

  describe('getSupportedDataApi', () => {
    it('returns similarity config support data', async () => {
      api.get.mockResolvedValue({ similarityConfigSupportedData: { models: ['request'] } })
      const result = await getSupportedDataApi('request')
      expect(result).toEqual({ models: ['request'] })
    })
  })

  describe('getAiStudioToolsSupportedDataApi', () => {
    it('calls get with params', async () => {
      api.get.mockResolvedValue([{ key: 'request', groups: [] }])
      await getAiStudioToolsSupportedDataApi({ filter: 'test' })
      expect(api.get).toHaveBeenCalledWith('ai_studio/tools/supportedData', expect.any(Object))
    })

    it('passes the resolved payload straight through to the transform', async () => {
      const payload = [{ key: 'request', groups: [] }]
      api.get.mockResolvedValue(payload)
      const result = await getAiStudioToolsSupportedDataApi()
      expect(result).toEqual(payload)
    })

    it('defaults to an empty array when the response is falsy', async () => {
      api.get.mockResolvedValue(null)
      const result = await getAiStudioToolsSupportedDataApi()
      expect(result).toEqual([])
    })
  })

  describe('getSimilarityConfigApi', () => {
    it('transforms response', async () => {
      api.get.mockResolvedValue({ id: 1, enabled: true })
      const result = await getSimilarityConfigApi()
      expect(result.simTransformed).toBe(true)
    })
  })

  describe('updateAiModelApi', () => {
    it('calls patch with transformed data', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      await updateAiModelApi('ai_agent', 1, { name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'ai_studio/ai_agent/1',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteAiModelApi', () => {
    it('calls delete with ids', async () => {
      api.delete.mockResolvedValue({})
      await deleteAiModelApi('ai_agent', [1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        'ai_studio/ai_agent/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('createAiModelApi', () => {
    it('calls post with transformed data', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createAiModelApi({ name: 'New Agent' }, 'ai_agent')
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_agent',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('cloneAiAgentApi', () => {
    it('omits id/uuid/timestamps and transforms', async () => {
      api.post.mockResolvedValue({ id: 2, name: 'Clone' })
      const result = await cloneAiAgentApi(
        { id: 1, uuid: 'u1', name: 'Original', createdTime: 1000 },
        'ai_agent'
      )
      expect(result.transformed).toBe(true)
    })
  })

  describe('getAiModelApi', () => {
    it('calls get and transforms', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getAiModelApi('ai_agent', 1)
      expect(result.transformed).toBe(true)
    })
  })

  describe('getEmbedingHistoryApi', () => {
    it('transforms embedding history list', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getEmbedingHistoryApi(10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].embTransformed).toBe(true)
    })
  })

  describe('getSummaryApi', () => {
    it('returns empty string for missing params', async () => {
      const result = await getSummaryApi(null, 1)
      expect(result).toBe('')
    })

    it('calls get and transforms when valid', async () => {
      api.get.mockResolvedValue({ summary: 'test' })
      const result = await getSummaryApi('request', 1)
      expect(result.summaryTransformed).toBe(true)
    })
  })

  describe('runSummarizerApi', () => {
    it('returns empty string for missing params', async () => {
      const result = await runSummarizerApi(null, 1)
      expect(result).toBe('')
    })
  })

  describe('deleteSummaryApi', () => {
    it('resolves for missing params', async () => {
      await expect(deleteSummaryApi(null, 1)).resolves.toBeUndefined()
    })
  })

  describe('updateSummaryApi', () => {
    it('resolves for missing params', async () => {
      await expect(updateSummaryApi(null, 1, 'text')).resolves.toBeUndefined()
    })
  })

  describe('runResponseGeneratorApi', () => {
    it('returns trimmed result', async () => {
      api.post.mockResolvedValue({ result: '  response text  ' })
      const result = await runResponseGeneratorApi('request', 1, 'reply', 'formal')
      expect(result).toBe('response text')
    })

    it('returns empty string for non-string result', async () => {
      api.post.mockResolvedValue({ result: null })
      const result = await runResponseGeneratorApi('request', 1, 'reply')
      expect(result).toBe('')
    })
  })

  describe('runSolutionAssistantApi', () => {
    it('returns null for missing params', async () => {
      const result = await runSolutionAssistantApi(null, 1)
      expect(result).toBeNull()
    })
  })

  describe('runAiToneEnhancerApi', () => {
    it('returns trimmed result', async () => {
      api.post.mockResolvedValue({ result: ' enhanced ' })
      const result = await runAiToneEnhancerApi('text', 'formal')
      expect(result).toBe('enhanced')
    })
  })

  describe('retrySentimentApi', () => {
    it('returns null for missing params', async () => {
      const result = await retrySentimentApi(null, 1)
      expect(result).toBeNull()
    })
  })

  describe('retrySentimentReasonApi', () => {
    it('returns null for missing params', async () => {
      const result = await retrySentimentReasonApi(null, 1)
      expect(result).toBeNull()
    })
  })

  describe('getAiAgentVersionHistoryApi', () => {
    it('returns empty for no uuid', async () => {
      const result = await getAiAgentVersionHistoryApi('ai_agent', null, 10, 0)
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('fetches and transforms version history', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1, version: 1 }], totalCount: 1 })
      const result = await getAiAgentVersionHistoryApi('ai_agent', 'uuid-1', 10, 0)
      expect(result.items).toHaveLength(1)
    })
  })

  describe('getAiAgentVersionViewApi', () => {
    it('rejects when uuid or version missing', async () => {
      await expect(getAiAgentVersionViewApi('ai_agent', null, 1)).rejects.toThrow()
    })
  })

  describe('restoreAiAgentVersionApi', () => {
    it('rejects when uuid or version missing', async () => {
      await expect(restoreAiAgentVersionApi('ai_agent', null, 1)).rejects.toThrow()
    })
  })

  describe('bulkDeleteApi', () => {
    it('processes success and failure ids', async () => {
      api.delete.mockResolvedValue({ successIds: [1], failerIds: { 2: { userMessage: 'in use' } } })
      const result = await bulkDeleteApi('ai_agent', [1, 2])
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0].id).toBe(2)
    })
  })

  describe('bulkRestoreApi', () => {
    it('calls patch with ids', async () => {
      api.patch.mockResolvedValue({})
      await bulkRestoreApi('ai_agent', [1, 2])
      expect(api.patch).toHaveBeenCalledWith(
        'ai_studio/ai_agent/restore',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  describe('getQualificationFilterOptionsApi', () => {
    it('transforms options', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1, name: 'Opt' }] })
      const result = await getQualificationFilterOptionsApi('request')
      expect(result).toHaveLength(1)
    })
  })

  describe('getAiDashboardDataApi', () => {
    it('transforms dashboard data', async () => {
      api.post.mockResolvedValue({ kpis: [] })
      const result = await getAiDashboardDataApi({})
      expect(result.dashTransformed).toBe(true)
    })
  })

  describe('Governance Config APIs', () => {
    it('getAiGovernanceConfigApi transforms response', async () => {
      api.get.mockResolvedValue({ enable: true })
      const result = await getAiGovernanceConfigApi()
      expect(result.govTransformed).toBe(true)
    })

    it('updateAiGovernanceConfigApi transforms both ways', async () => {
      api.patch.mockResolvedValue({ enable: true })
      const result = await updateAiGovernanceConfigApi({ enable: true })
      expect(result.govTransformed).toBe(true)
    })
  })

  describe('Folder APIs', () => {
    it('createAiFolderApi transforms data', async () => {
      api.post.mockResolvedValue({ id: 1, name: 'F' })
      const result = await createAiFolderApi({ name: 'F' })
      expect(result.folderTransformed).toBe(true)
    })

    it('getAiFoldersApi fetches list', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAiFoldersApi(null, 10, 0)
      expect(result.items).toHaveLength(1)
    })

    it('getAiFolderApi fetches single', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getAiFolderApi(1)
      expect(result.folderTransformed).toBe(true)
    })

    it('updateAiFolderApi updates', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      const result = await updateAiFolderApi(1, { name: 'Updated' })
      expect(result.folderTransformed).toBe(true)
    })

    it('deleteAiFolderApi deletes', async () => {
      api.delete.mockResolvedValue({})
      await deleteAiFolderApi(1, true)
      expect(api.delete).toHaveBeenCalled()
    })
  })

  describe('Knowledge Set APIs', () => {
    it('createAiKnowledgeSetApi creates', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createAiKnowledgeSetApi({ name: 'KS' })
      expect(result.ksTransformed).toBe(true)
    })

    it('getAiKnowledgeSetApi fetches', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getAiKnowledgeSetApi(1)
      expect(result.ksTransformed).toBe(true)
    })

    it('deleteAiKnowledgeSetApi deletes', async () => {
      api.delete.mockResolvedValue({})
      await deleteAiKnowledgeSetApi(1, false)
      expect(api.delete).toHaveBeenCalled()
    })
  })

  describe('Knowledge Source APIs', () => {
    it('getAiKnowledgeSourcesApi fetches with filters', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAiKnowledgeSourcesApi(10, 'website', 10, 0)
      expect(result.items).toHaveLength(1)
    })

    it('addAiKnowledgeSourceApi posts data', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await addAiKnowledgeSourceApi({ aiKnowledgeSetId: 1 })
      expect(api.post).toHaveBeenCalled()
    })
  })

  describe('isProcessRunningApi', () => {
    it('calls get', async () => {
      api.get.mockResolvedValue({ running: false })
      await isProcessRunningApi()
      expect(api.get).toHaveBeenCalledWith('embedding/isRunning', {})
    })
  })

  describe('regenerateEmbeddingsApi', () => {
    it('posts models', async () => {
      api.post.mockResolvedValue({ status: 'ok' })
      const result = await regenerateEmbeddingsApi(['request'])
      expect(api.post).toHaveBeenCalled()
    })
  })

  describe('toggleSimilarityConfigApi', () => {
    it('sends enabled flag', async () => {
      api.patch.mockResolvedValue({})
      await toggleSimilarityConfigApi(true)
      expect(api.patch).toHaveBeenCalledWith(
        'similarity-config',
        { enabled: true },
        expect.any(Object)
      )
    })
  })

  describe('toggleAiModelApi', () => {
    it('sends enabled flag', async () => {
      api.patch.mockResolvedValue({})
      await toggleAiModelApi(1, { enabled: false })
      expect(api.patch).toHaveBeenCalledWith('ai-model/1', { enabled: false }, expect.any(Object))
    })
  })

  describe('getSimilaryConfigParametersApi', () => {
    it('returns embeddingParameters', async () => {
      api.get.mockResolvedValue({ embeddingParameters: { foo: 'bar' } })
      const result = await getSimilaryConfigParametersApi('request')
      expect(api.get).toHaveBeenCalledWith('request/similarity-parameters')
      expect(result).toEqual({ foo: 'bar' })
    })
  })

  describe('updateSimilarityConfiParametergApi', () => {
    it('patches embeddingParameters', async () => {
      api.patch.mockResolvedValue({ embeddingParameters: { k: 1 } })
      const result = await updateSimilarityConfiParametergApi('request', { k: 1 })
      expect(api.patch).toHaveBeenCalledWith(
        'request/similarity-parameters',
        { embeddingParameters: { k: 1 } },
        expect.any(Object)
      )
      expect(result).toEqual({ k: 1 })
    })
  })

  describe('updateSimilarityConfigApi', () => {
    it('patches similarity-config', async () => {
      api.patch.mockResolvedValue({})
      await updateSimilarityConfigApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        'similarity-config',
        expect.objectContaining({ simForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getPiiSupportedDataApi', () => {
    it('returns categories when already shaped', async () => {
      api.get.mockResolvedValue({ data: { categories: [{ key: 'a' }] } })
      const result = await getPiiSupportedDataApi('ai_agent')
      expect(result).toEqual({ categories: [{ key: 'a' }] })
    })

    it('returns piiCategories when present', async () => {
      api.get.mockResolvedValue({ piiCategories: [{ key: 'b' }] })
      const result = await getPiiSupportedDataApi('ai_agent')
      expect(result).toEqual({ categories: [{ key: 'b' }] })
    })

    it('groups identifiers when array', async () => {
      api.get.mockResolvedValue([
        { name: 'EMAIL', description: 'email', displayName: 'Email', group: 'Personal' },
        { name: 'CC', description: 'cc', displayName: 'CC', group: 'Personal' },
      ])
      const result = await getPiiSupportedDataApi('ai_agent')
      expect(result.categories).toHaveLength(1)
      expect(result.categories[0].identifiers).toHaveLength(2)
    })

    it('groups identifiers when object', async () => {
      api.get.mockResolvedValue({ personal: [{ name: 'EMAIL' }] })
      const result = await getPiiSupportedDataApi('ai_agent')
      expect(result.categories.length).toBeGreaterThan(0)
    })

    it('catches and rethrows errors', async () => {
      api.get.mockRejectedValue(new Error('fail'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await expect(getPiiSupportedDataApi('ai_agent')).rejects.toThrow('fail')
      consoleSpy.mockRestore()
    })
  })

  describe('uploadAvatarFileApi', () => {
    it('posts FormData and returns refFileName', async () => {
      api.post.mockResolvedValue({ realName: 'a.png', refFileName: 'ref1', id: 1 })
      const file = new File(['x'], 'a.png', { type: 'image/png' })
      const result = await uploadAvatarFileApi(file, 'ai_agent')
      expect(api.post).toHaveBeenCalled()
      expect(result.refFileName).toBe('ref1')
    })

    it('catches and rethrows errors', async () => {
      api.post.mockRejectedValue(new Error('upload-err'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const file = new File(['x'], 'a.png')
      await expect(uploadAvatarFileApi(file)).rejects.toThrow('upload-err')
      consoleSpy.mockRestore()
    })
  })

  describe('bulkCreateAiKnowledgeSourceApi', () => {
    it('posts bulk create', async () => {
      api.post.mockResolvedValue({})
      await bulkCreateAiKnowledgeSourceApi({ foo: 'bar' })
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/floto_file/bulk/create',
        { foo: 'bar' },
        expect.any(Object)
      )
    })
  })

  describe('crawlStagedApi', () => {
    it('posts crawl-staged', async () => {
      api.post.mockResolvedValue({})
      await crawlStagedApi(5, { foo: 'bar' })
      expect(api.post).toHaveBeenCalledWith('ai_studio/ai_knowledge/5/crawl-staged', { foo: 'bar' })
    })
  })

  describe('getAiKnowledgeSetTreeApi', () => {
    it('posts tree query with qualDetails', async () => {
      api.post.mockResolvedValue([{ id: 1 }])
      await getAiKnowledgeSetTreeApi({ filter: 'x' })
      expect(api.post).toHaveBeenCalledWith('ai_studio/ai_knowledgeset/tree', {
        qualDetails: { filter: 'x' },
      })
    })

    it('posts empty payload when no qualDetails', async () => {
      api.post.mockResolvedValue([])
      await getAiKnowledgeSetTreeApi()
      expect(api.post).toHaveBeenCalledWith('ai_studio/ai_knowledgeset/tree', {})
    })
  })

  describe('getAiKnowledgeChunksApi', () => {
    it('fetches and transforms chunks', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAiKnowledgeChunksApi(10, 20, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('returns empty when objectList missing', async () => {
      api.get.mockResolvedValue({})
      const result = await getAiKnowledgeChunksApi(10)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('recrawlAiKnowledgeApi', () => {
    it('posts recrawl', async () => {
      api.post.mockResolvedValue({})
      await recrawlAiKnowledgeApi(5)
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/5/recrawl',
        {},
        expect.any(Object)
      )
    })
  })

  describe('retryAiKnowledgeApi', () => {
    it('posts retry', async () => {
      api.post.mockResolvedValue({})
      await retryAiKnowledgeApi(5)
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/5/retry',
        {},
        expect.any(Object)
      )
    })
  })

  describe('getWebsitePagesApi', () => {
    it('gets website pages', async () => {
      api.get.mockResolvedValue([])
      await getWebsitePagesApi(7)
      expect(api.get).toHaveBeenCalledWith('ai/v1/rag/websites/7/pages')
    })
  })

  describe('processStagedPagesApi', () => {
    it('posts process-staged', async () => {
      api.post.mockResolvedValue({})
      await processStagedPagesApi(7, { foo: 1 })
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/7/process-staged',
        { foo: 1 },
        expect.any(Object)
      )
    })
  })

  describe('updateAiKnowledgeApi', () => {
    it('patches', async () => {
      api.patch.mockResolvedValue({})
      await updateAiKnowledgeApi(7, { foo: 1 })
      expect(api.patch).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/7',
        { foo: 1 },
        expect.any(Object)
      )
    })
  })

  describe('removeKbArticlesFromAiKnowledgeApi', () => {
    it('deletes kb articles', async () => {
      api.delete.mockResolvedValue({})
      await removeKbArticlesFromAiKnowledgeApi(7, [1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/7/kb-articles',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('addKbArticlesToAiKnowledgeSetApi', () => {
    it('posts kb articles', async () => {
      api.post.mockResolvedValue({})
      await addKbArticlesToAiKnowledgeSetApi(7, [1, 2])
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledgeset/7/kb-articles',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  describe('getAiKnowledgeApi', () => {
    it('fetches and transforms', async () => {
      api.get.mockResolvedValue({ id: 1 })
      await getAiKnowledgeApi(1)
      expect(api.get).toHaveBeenCalledWith('ai_studio/ai_knowledge/1')
    })
  })

  describe('deleteAiKnowledgeApi', () => {
    it('deletes', async () => {
      api.delete.mockResolvedValue({})
      await deleteAiKnowledgeApi(7, true)
      expect(api.delete).toHaveBeenCalled()
    })
  })

  describe('bulkDeleteAiKnowledgeApi', () => {
    it('bulk deletes', async () => {
      api.delete.mockResolvedValue({})
      await bulkDeleteAiKnowledgeApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('searchAiKnowledgeSetApi', () => {
    it('posts and transforms', async () => {
      api.post.mockResolvedValue({ results: [] })
      await searchAiKnowledgeSetApi(1, { q: 'foo' })
      expect(api.post).toHaveBeenCalledWith('ai_studio/ai_knowledgeset/1/search', { q: 'foo' })
    })
  })

  describe('Knowledge Schedule APIs', () => {
    it('createAiKnowledgeScheduleApi posts', async () => {
      api.post.mockResolvedValue({})
      await createAiKnowledgeScheduleApi(7, { every: 1 })
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledge/7/schedule',
        { every: 1 },
        expect.any(Object)
      )
    })

    it('updateAiKnowledgeScheduleApi patches', async () => {
      api.patch.mockResolvedValue({})
      await updateAiKnowledgeScheduleApi(7, { every: 1 })
      expect(api.patch).toHaveBeenCalled()
    })

    it('getAiKnowledgeScheduleApi gets', async () => {
      api.get.mockResolvedValue({})
      await getAiKnowledgeScheduleApi(7)
      expect(api.get).toHaveBeenCalledWith('ai_studio/ai_knowledge/7/schedule', expect.any(Object))
    })

    it('deleteAiKnowledgeScheduleApi deletes', async () => {
      api.delete.mockResolvedValue({})
      await deleteAiKnowledgeScheduleApi(7)
      expect(api.delete).toHaveBeenCalled()
    })
  })

  describe('buildSecureImageUrl', () => {
    it('returns null when no refFileName', () => {
      expect(buildSecureImageUrl(null)).toBeNull()
    })

    it('returns url with token', () => {
      const url = buildSecureImageUrl('abc.png')
      expect(url).toContain('/api/download/file/abc.png')
      expect(url).toContain('mid=mock-token')
    })
  })

  describe('My Agent/Team APIs', () => {
    it('getMyAgentsApi maps objectList', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
      const result = await getMyAgentsApi()
      expect(result).toHaveLength(1)
    })

    it('getMyAgentsApi returns empty list if missing', async () => {
      api.get.mockResolvedValue(null)
      const result = await getMyAgentsApi()
      expect(result).toEqual([])
    })

    it('getMyTeamsApi maps objectList', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
      const result = await getMyTeamsApi()
      expect(result).toHaveLength(1)
    })

    it('getCportalMyTeamsApi maps objectList', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
      const result = await getCportalMyTeamsApi()
      expect(result).toHaveLength(1)
    })
  })

  describe('updateAiKnowledgeSetApi', () => {
    it('patches knowledge set', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      const result = await updateAiKnowledgeSetApi(1, { name: 'New' })
      expect(api.patch).toHaveBeenCalled()
      expect(result.ksTransformed).toBe(true)
    })
  })

  describe('getAiKnowledgeSetsApi extended', () => {
    it('uses folderId qualification', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAiKnowledgeSetsApi(5, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledgeset/search/byqual?resolve=true',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('merges qualDetails with folderId', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAiKnowledgeSetsApi(5, { quals: [{ a: 1 }] }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })

    it('uses qualDetails-only when no folderId', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAiKnowledgeSetsApi(null, { quals: [] }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })

    it('uses empty payload when no qualDetails or folderId', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAiKnowledgeSetsApi(null, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'ai_studio/ai_knowledgeset/search/byqual?resolve=true',
        {},
        expect.any(Object)
      )
    })
  })

  describe('getAiGovernanceConfigApi error path', () => {
    it('returns default on error', async () => {
      api.get.mockRejectedValue(new Error('fail'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const result = await getAiGovernanceConfigApi()
      expect(result.govTransformed).toBe(true)
      consoleSpy.mockRestore()
    })
  })

  describe('getAiAgentVersionViewApi success', () => {
    it('returns response when valid', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getAiAgentVersionViewApi('ai_agent', 'uuid', 'v1')
      expect(api.get).toHaveBeenCalledWith('/ai_studio/ai_agent/version/uuid/v1')
      expect(result).toEqual({ id: 1 })
    })
  })

  describe('restoreAiAgentVersionApi success', () => {
    it('patches when valid', async () => {
      api.patch.mockResolvedValue({})
      await restoreAiAgentVersionApi('ai_agent', 'uuid', 'v1')
      expect(api.patch).toHaveBeenCalled()
    })
  })

  describe('runSummarizerApi success', () => {
    it('posts and transforms summary', async () => {
      api.post.mockResolvedValue({ s: 'sum' })
      const result = await runSummarizerApi('req', 1)
      expect(result.summaryTransformed).toBe(true)
    })
  })

  describe('deleteSummaryApi success', () => {
    it('deletes when valid', async () => {
      api.delete.mockResolvedValue({})
      await deleteSummaryApi('req', 1)
      expect(api.delete).toHaveBeenCalled()
    })
  })

  describe('updateSummaryApi success', () => {
    it('patches with trimmed summary when valid', async () => {
      api.patch.mockResolvedValue({})
      await updateSummaryApi('req', 1, '  text  ')
      expect(api.patch).toHaveBeenCalledWith('text_intelligence/req/1/summarizer', {
        summary: 'text',
      })
    })
  })

  describe('runSolutionAssistantApi success', () => {
    it('returns response data when valid', async () => {
      api.post.mockResolvedValue({ ok: true })
      const result = await runSolutionAssistantApi('req', 1)
      expect(result).toEqual({ ok: true })
    })
  })

  describe('retrySentimentApi/retrySentimentReasonApi success', () => {
    it('returns data when valid', async () => {
      api.post.mockResolvedValue({ ok: true })
      const result = await retrySentimentApi('req', 1)
      expect(result).toEqual({ ok: true })
    })

    it('retrySentimentReasonApi works', async () => {
      api.post.mockResolvedValue({ ok: true })
      const result = await retrySentimentReasonApi('req', 1)
      expect(result).toEqual({ ok: true })
    })
  })
})

describe('getAiStudioToolsSupportedDataApi on the support portal', () => {
  it('calls cportal/ai_studio/tools/supportedData', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    api.get.mockResolvedValueOnce({})
    await getAiStudioToolsSupportedDataApi()
    expect(api.get).toHaveBeenCalledWith('cportal/ai_studio/tools/supportedData', expect.anything())
  })
})
