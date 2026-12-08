import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))
vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `/api/image/${ref}`),
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, forServer: true })),
}))
vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((d) => 'formatted-date'),
}))

import {
  transformAiModel,
  transformAiModelForServer,
  transformAiStudioToolsSupportedData,
  transformAiAgentVersionHistory,
  transformAiSimilarity,
  transformAiSimilarityForServer,
  transformPiiSupportedData,
  transformEmbeddingHistory,
  AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS,
  STORE_TO_API_KEYS,
  transformAiTextIntelligenceConfig,
  transformAiTextIntelligenceConfigForServer,
  transformAiTextIntelligenceAppConfig,
  transformSummary,
  transformAiGovernanceConfig,
  transformAiGovernanceConfigForServer,
  transformAiFolder,
  transformAiFolderForServer,
  transformAiKnowledgeSet,
  transformAiKnowledgeSetForServer,
  transformAiKnowledgeSource,
  transformAiKnowledgeSourceForServer,
  transformAddAiKnowledgeSourceForServer,
  transformAiKnowledgeSetTree,
  transformAiKnowledgeChunk,
  transformQualificationOption,
  transformAiDashboardData,
  transformGroupedSearchResults,
} from '@data/ai-management'

describe('ai-management.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAiModel', () => {
    it('transforms basic AI model', () => {
      const result = transformAiModel({
        id: 1,
        uuid: 'uuid-1',
        name: 'Model 1',
        enabled: true,
        description: 'desc',
        modelProviderId: 10,
        updatebleOob: true,
        deleteableOob: false,
        modelType: 'agent',
        tags: ['tag1'],
        createdById: 5,
        createdTime: 1000,
      })
      expect(result.id).toBe(1)
      expect(result.uuid).toBe('uuid-1')
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.tags).toEqual(['tag1'])
    })

    it('derives enabled from inActive when enabled is undefined', () => {
      const result = transformAiModel({
        id: 1,
        inActive: true,
      })
      expect(result.enabled).toBe(false)
    })

    it('transforms avatar from iconAttachment', () => {
      const result = transformAiModel({
        id: 1,
        iconAttachment: { refFileName: 'icon.png' },
      })
      expect(result.avatar).toBe('/api/image/icon.png')
      expect(result.iconAttachment).toBeDefined()
    })

    it('uses existing avatar over iconAttachment', () => {
      const result = transformAiModel({
        id: 1,
        avatar: '/existing-avatar.png',
        iconAttachment: { refFileName: 'icon.png' },
      })
      expect(result.avatar).toBe('/existing-avatar.png')
    })

    it('transforms members with guids', () => {
      const result = transformAiModel({
        id: 1,
        members: [{ memberUuid: 'u1', role: 'worker' }, { memberUuid: 'u2' }],
      })
      expect(result.members).toHaveLength(2)
      expect(result.members[0].guid).toBe('mock-guid')
      expect(result.members[1].role).toBe('')
    })

    it('handles empty members', () => {
      const result = transformAiModel({ id: 1, members: null })
      expect(result.members).toEqual([])
    })

    it('transforms aiKnowledgeRetrievalConfig', () => {
      const result = transformAiModel({
        id: 1,
        aiKnowledgeRetrievalConfig: {
          aiKnowledgeSetIds: [1, 2],
          topK: 5,
          vectorScore: 0.8,
        },
      })
      expect(result.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds).toEqual([1, 2])
      expect(result.aiKnowledgeRetrievalConfig.topK).toBe(5)
      expect(result.aiKnowledgeRetrievalConfig.vectorScore).toBe(0.8)
    })

    it('falls back to documentInfo for knowledge config', () => {
      const result = transformAiModel({
        id: 1,
        documentInfo: {
          aiKnowledgeSetIds: [3, 4],
          topK: 10,
          vectorScore: 0.9,
        },
      })
      expect(result.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds).toEqual([3, 4])
    })

    it('defaults arrays and strings', () => {
      const result = transformAiModel({ id: 1 })
      expect(result.tags).toEqual([])
      expect(result.persona).toBe('')
      expect(result.goal).toBe('')
      expect(result.suggestedActions).toEqual([])
      expect(result.restrictedWords).toEqual([])
      expect(result.restrictedTopics).toEqual([])
      expect(result.piiConfig.entities).toEqual([])
    })
  })

  describe('transformAiModelForServer', () => {
    it('transforms basic fields, skipping transformedProps', () => {
      const result = transformAiModelForServer({
        id: 1,
        name: 'Agent',
        tags: ['t1'],
        groupIds: [1],
        userIds: [2],
        tools: ['tool1'],
        restrictedWords: ['bad'],
        restrictedTopics: ['politics'],
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Agent')
      expect(result.tags).toEqual(['t1'])
      expect(result.groupIds).toEqual([1])
      expect(result.tools).toEqual(['tool1'])
    })

    it('excludes apiKey and members from direct copy', () => {
      const result = transformAiModelForServer({
        apiKey: 'secret',
        name: 'Test',
      })
      expect(result.apiKey).toBeUndefined()
      expect(result.name).toBe('Test')
    })

    it('transforms suggestedActions filtering empty entries', () => {
      const result = transformAiModelForServer({
        suggestedActions: [
          { actionName: 'Action 1', prompt: 'Do something' },
          null,
          { actionName: '', prompt: '' },
          { actionName: 'Action 2', prompt: 'Do more' },
        ],
      })
      expect(result.suggestedActions).toHaveLength(2)
      expect(result.suggestedActions[0].actionName).toBe('Action 1')
    })

    it('transforms aiKnowledgeRetrievalConfig', () => {
      const result = transformAiModelForServer({
        aiKnowledgeRetrievalConfig: {
          aiKnowledgeSetIds: [1, 2],
          topK: 5,
          vectorScore: 0.8,
        },
      })
      expect(result.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds).toEqual([1, 2])
      expect(result.aiKnowledgeRetrievalConfig.topK).toBe(5)
    })

    it('transforms members filtering empty entries', () => {
      const result = transformAiModelForServer({
        members: [
          { memberUuid: 'u1', role: 'worker' },
          null,
          { memberUuid: '', role: '' },
          { memberUuid: 'u2' },
        ],
      })
      expect(result.members).toHaveLength(2)
      expect(result.members[0].memberUuid).toBe('u1')
      expect(result.members[0].aiAgentType).toBe('agent')
    })

    it('transforms iconAttachment with refFileName', () => {
      const result = transformAiModelForServer({
        iconAttachment: { refFileName: 'icon.png' },
      })
      expect(result.iconAttachment).toBeDefined()
      expect(result.iconAttachment.forServer).toBe(true)
    })

    it('sets iconAttachment to null when no refFileName', () => {
      const result = transformAiModelForServer({
        iconAttachment: {},
      })
      expect(result.iconAttachment).toBeNull()
    })

    it('transforms piiConfig', () => {
      const result = transformAiModelForServer({
        piiConfig: { enabled: true, entities: ['email'] },
      })
      expect(result.piiConfig.enabled).toBe(true)
      expect(result.piiConfig.entities).toEqual(['email'])
    })

    it('defaults piiConfig when empty', () => {
      const result = transformAiModelForServer({
        piiConfig: null,
      })
      expect(result.piiConfig.enabled).toBe(false)
      expect(result.piiConfig.entities).toEqual([])
    })

    it('transforms agentAssignments', () => {
      const result = transformAiModelForServer({
        agentAssignments: [
          { agentId: 1, agentRole: 'researcher' },
          null,
          { agentId: 0, agentRole: 'worker' },
        ],
      })
      expect(result.agentAssignments).toHaveLength(1)
      expect(result.agentAssignments[0].agentId).toBe(1)
    })

    it('defaults description to empty string', () => {
      const result = transformAiModelForServer({ description: null })
      expect(result.description).toBe('')
    })

    it('defaults array fields to empty array when not array', () => {
      const result = transformAiModelForServer({
        tags: 'not-array',
        groupIds: null,
        tools: undefined,
      })
      expect(result.tags).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.tools).toEqual([])
    })
  })

  describe('transformAiStudioToolsSupportedData', () => {
    // The server sends the rail already composed — panes in order, sections grouped. These cover
    // the normalisation and flattening that is left, not layout decisions.
    it('normalizes a pane into tools and groups', () => {
      const result = transformAiStudioToolsSupportedData([
        {
          key: 'request',
          groups: [
            {
              name: 'Record',
              tools: [
                { identifier: 't1', displayName: 'Create Request', description: 'Creates it' },
                { identifier: 't2', displayName: 'Update Request' },
              ],
            },
          ],
        },
        {
          key: 'change',
          groups: [{ name: 'Record', tools: [{ id: 'c1', name: 'Create Change' }] }],
        },
      ])
      expect(result.modules.map((m) => m.key)).toEqual(['request', 'change'])
      expect(result.toolsByModule.request).toHaveLength(2)
      expect(result.toolsByModule.request[0].name).toBe('Create Request')
      expect(result.toolsByModule.change[0].id).toBe('c1')
    })

    it('keeps the order the server sent, rather than sorting', () => {
      const result = transformAiStudioToolsSupportedData([
        { key: 'request', groups: [{ name: 'Record', tools: [{ id: 'r1', name: 'Create' }] }] },
        {
          key: 'service_catalog',
          groups: [{ name: 'Service Catalog', tools: [{ id: 's1', name: 'Raise' }] }],
        },
        { key: 'problem', groups: [{ name: 'Search', tools: [{ id: 'p1', name: 'Find' }] }] },
      ])
      expect(result.modules.map((m) => m.key)).toEqual(['request', 'service_catalog', 'problem'])
      expect(result.groupsByModule.request.map((g) => g.name)).toEqual(['Record'])
    })

    it('nests children under their parent and sums the count', () => {
      const result = transformAiStudioToolsSupportedData([
        {
          key: 'asset',
          children: [
            {
              key: 'asset_hardware',
              groups: [{ name: 'Search', tools: [{ id: 'a1', name: 'HW' }] }],
            },
            {
              key: 'asset_software',
              groups: [{ name: 'Search', tools: [{ id: 'a2', name: 'SW' }] }],
            },
          ],
        },
      ])
      const parent = result.modules.find((m) => m.isParent)
      expect(parent.key).toBe('asset')
      expect(parent.toolCount).toBe(2)
      expect(result.modules.filter((m) => m.parentKey === 'asset')).toHaveLength(2)
      expect(result.toolsByModule.asset_hardware).toHaveLength(1)
    })

    it('drops a tool with no id or name, and a pane left empty by it', () => {
      const result = transformAiStudioToolsSupportedData([
        {
          key: 'request',
          groups: [{ name: 'Record', tools: [{ description: 'nameless' }, null, 42] }],
        },
      ])
      expect(result.modules).toEqual([])
      expect(result.toolsByModule).toEqual({})
    })

    it('defaults a missing icon to wrench', () => {
      const result = transformAiStudioToolsSupportedData([
        { key: 'request', groups: [{ tools: [{ id: 'x1', name: 'Mystery' }] }] },
      ])
      expect(result.toolsByModule.request[0].icon).toBe('wrench')
    })

    it('handles an empty or missing payload', () => {
      expect(transformAiStudioToolsSupportedData([]).modules).toEqual([])
      expect(transformAiStudioToolsSupportedData().modules).toEqual([])
      expect(transformAiStudioToolsSupportedData({}).modules).toEqual([])
    })
  })

  describe('transformAiAgentVersionHistory', () => {
    it('transforms version history', () => {
      const result = transformAiAgentVersionHistory({
        id: 1,
        version: 2,
        updatedTime: 1000,
        publishedBy: 5,
        updatedByName: 'Admin',
        versionStatus: 'PUBLISHED',
      })
      expect(result.id).toBe(1)
      expect(result.version).toBe(2)
      expect(result.userId).toBe(5)
      expect(result.isCurrent).toBe(true)
    })

    it('returns null for null input', () => {
      expect(transformAiAgentVersionHistory(null)).toBeNull()
    })

    it('falls back to updatedById when publishedBy missing', () => {
      const result = transformAiAgentVersionHistory({
        id: 1,
        updatedById: 10,
      })
      expect(result.userId).toBe(10)
    })

    it('isCurrent is true for numeric status 1', () => {
      const result = transformAiAgentVersionHistory({
        id: 1,
        versionStatus: 1,
      })
      expect(result.isCurrent).toBe(true)
    })
  })

  describe('transformAiSimilarity', () => {
    it('transforms similarity config', () => {
      const result = transformAiSimilarity({
        id: 1,
        enabled: true,
        model: ['request'],
        resultCount: 5,
        similarityScore: 0.8,
        aiModelId: 10,
      })
      expect(result.aiModel).toBe(10)
      expect(result.enabled).toBe(true)
      expect(result.resultCount).toBe(5)
    })
  })

  describe('transformAiSimilarityForServer', () => {
    it('transforms with array model', () => {
      const result = transformAiSimilarityForServer({
        aiModel: 10,
        enabled: true,
        model: ['request', 'change'],
        resultCount: 5,
        similarityScore: 0.8,
      })
      expect(result.aiModelId).toBe(10)
      expect(result.model).toEqual(['request', 'change'])
    })

    it('converts object model to keys', () => {
      const result = transformAiSimilarityForServer({
        aiModel: 10,
        enabled: true,
        model: { request: true, change: true },
        resultCount: 5,
        similarityScore: 0.8,
      })
      expect(result.model).toEqual(['request', 'change'])
    })
  })

  describe('transformPiiSupportedData', () => {
    it('transforms PII categories with identifiers', () => {
      const result = transformPiiSupportedData({
        categories: [
          {
            key: 'personal',
            titleKey: 'personal',
            title: 'Personal',
            identifiers: [{ id: 1, name: 'SSN', example: '123-45-6789', category: 'personal' }],
          },
        ],
      })
      expect(result.categories).toHaveLength(1)
      expect(result.categories[0].identifiers[0].name).toBe('SSN')
    })

    it('handles missing categories', () => {
      const result = transformPiiSupportedData({})
      expect(result.categories).toEqual([])
    })
  })

  describe('transformEmbeddingHistory', () => {
    it('transforms embedding history', () => {
      const result = transformEmbeddingHistory({
        id: 1,
        userId: 5,
        aiModelProvider: 'openai',
        modelName: 'gpt-4',
        generatedDate: 1000,
        refModel: 'request',
        success: true,
        remarks: 'OK',
      })
      expect(result.date).toBe(1000)
      expect(result.moduleName).toBe('request')
      expect(result.status).toBe(true)
    })
  })

  describe('transformAiTextIntelligenceConfig', () => {
    it('returns enabled from boolean', () => {
      expect(transformAiTextIntelligenceConfig(true)).toEqual({ enabled: true })
      expect(transformAiTextIntelligenceConfig(false)).toEqual({ enabled: false })
    })

    it('returns enabled from object', () => {
      expect(transformAiTextIntelligenceConfig({ enabled: true })).toEqual({ enabled: true })
      expect(transformAiTextIntelligenceConfig({ enabled: false })).toEqual({ enabled: false })
    })

    it('defaults to false for null/undefined', () => {
      expect(transformAiTextIntelligenceConfig(null)).toEqual({ enabled: false })
      expect(transformAiTextIntelligenceConfig(undefined)).toEqual({ enabled: false })
    })
  })

  describe('transformAiTextIntelligenceConfigForServer', () => {
    it('returns enabled boolean', () => {
      expect(transformAiTextIntelligenceConfigForServer({ enabled: true })).toEqual({
        enabled: true,
      })
      expect(transformAiTextIntelligenceConfigForServer(null)).toEqual({ enabled: false })
    })
  })

  describe('transformAiTextIntelligenceAppConfig', () => {
    it('returns empty object for null', () => {
      expect(transformAiTextIntelligenceAppConfig(null)).toEqual({})
      expect(transformAiTextIntelligenceAppConfig('not-object')).toEqual({})
    })

    it('maps API keys to store keys', () => {
      const result = transformAiTextIntelligenceAppConfig({
        summarizer: true,
        sentimentAnalysis: { enabled: false },
      })
      expect(Object.keys(result).length).toBeGreaterThan(0)
    })
  })

  describe('transformSummary', () => {
    it('transforms summary data', () => {
      const result = transformSummary({
        summary: 'Test summary',
        summaryGeneratedBy: 'AI',
        summaryGeneratedTime: 1000,
        summaryUpdatedBy: 'User',
        summaryUpdatedTime: 2000,
      })
      expect(result.summary).toBe('Test summary')
      expect(result.generatedBy).toBe('AI')
      expect(result.generatedDate).toBe(1000)
      expect(result.updatedBy).toBe('User')
      expect(result.updatedDate).toBe(2000)
    })
  })

  describe('transformAiGovernanceConfig', () => {
    it('transforms governance config with all fields', () => {
      const result = transformAiGovernanceConfig({
        enable: true,
        activePortalType: 'technician',
        memoryRetentionPeriod: '30',
        blockedModels: [1, 2],
        disableTools: ['tool1'],
        piiConfig: { enabled: true, entities: ['email'] },
        topicConfig: { enabled: true, topics: ['finance'] },
        blockedWordsConfig: { enabled: true, blockedWords: ['spam'] },
      })
      expect(result.enable).toBe(true)
      expect(result.blockedModels).toEqual([1, 2])
      expect(result.piiConfig.enabled).toBe(true)
      expect(result.topicConfig.topics).toEqual(['finance'])
      expect(result.blockedWordsConfig.blockedWords).toEqual(['spam'])
    })

    it('defaults all fields for empty input', () => {
      const result = transformAiGovernanceConfig({})
      expect(result.enable).toBe(false)
      expect(result.blockedModels).toEqual([])
      expect(result.disableTools).toEqual([])
      expect(result.piiConfig.enabled).toBe(false)
      expect(result.topicConfig.enabled).toBe(false)
      expect(result.blockedWordsConfig.enabled).toBe(false)
    })

    it('falls back to disabledTools when disableTools is missing', () => {
      const result = transformAiGovernanceConfig({
        disabledTools: ['tool1', 'tool2'],
      })
      expect(result.disableTools).toEqual(['tool1', 'tool2'])
    })
  })

  describe('transformAiGovernanceConfigForServer', () => {
    it('transforms with all fields', () => {
      const result = transformAiGovernanceConfigForServer({
        enable: true,
        activePortalType: 'technician',
        memoryRetentionPeriod: '30',
        chatHistoryRetentionPeriod: '60',
        modelAccessPolicyMode: 'allowed',
        blockedModels: [1],
        disableTools: ['tool1'],
        piiConfig: { enabled: true, entities: ['email'] },
        topicConfig: { enabled: true, topics: ['finance'] },
        blockedWordsConfig: { enabled: true, blockedWords: ['spam'] },
      })
      expect(result.enable).toBe(true)
      expect(result.blockedModels).toEqual([1])
      expect(result.piiConfig.enabled).toBe(true)
    })

    it('only includes explicitly present fields', () => {
      const result = transformAiGovernanceConfigForServer({
        enable: false,
      })
      expect(result.enable).toBe(false)
      expect(result).not.toHaveProperty('blockedModels')
      expect(result).not.toHaveProperty('piiConfig')
    })

    it('sets activePortalType to null for empty string', () => {
      const result = transformAiGovernanceConfigForServer({
        activePortalType: '',
      })
      expect(result.activePortalType).toBeNull()
    })
  })

  describe('transformAiFolder', () => {
    it('transforms folder data', () => {
      const result = transformAiFolder({
        id: 1,
        name: 'Folder 1',
        description: 'desc',
        aiKnowledgeSetCount: 5,
        accessLevel: 'public',
        companyIds: [1],
        groupIds: [2],
        userIds: [3],
        createdTime: 1000,
        updatedTime: 2000,
        createdBy: 5,
      })
      expect(result.id).toBe(1)
      expect(result.aiKnowledgeSetCount).toBe(5)
    })

    it('defaults empty arrays', () => {
      const result = transformAiFolder({ id: 1, name: 'F' })
      expect(result.companyIds).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.userIds).toEqual([])
      expect(result.aiKnowledgeSetCount).toBe(0)
    })
  })

  describe('transformAiFolderForServer', () => {
    it('transforms folder for server', () => {
      const result = transformAiFolderForServer({
        name: 'Folder',
        description: 'desc',
        accessLevel: 'public',
        companyIds: [1],
        groupIds: [2],
        userIds: [3],
      })
      expect(result.name).toBe('Folder')
      expect(result.companyIds).toEqual([1])
    })
  })

  describe('transformAiKnowledgeSet', () => {
    it('transforms knowledge set', () => {
      const result = transformAiKnowledgeSet({
        id: 1,
        name: 'KS1',
        description: 'desc',
        folderId: 10,
        totalKb: 5,
        totalWebsite: 3,
        totalFile: 2,
        agentsCount: 1,
        enabled: true,
      })
      expect(result.totalKb).toBe(5)
      expect(result.agentsCount).toBe(1)
    })

    it('defaults counts to 0', () => {
      const result = transformAiKnowledgeSet({ id: 1, name: 'KS' })
      expect(result.totalKb).toBe(0)
      expect(result.totalWebsite).toBe(0)
      expect(result.totalFile).toBe(0)
    })
  })

  describe('transformAiKnowledgeSetForServer', () => {
    it('only includes explicitly provided fields', () => {
      const result = transformAiKnowledgeSetForServer({
        name: 'KS',
        enabled: true,
      })
      expect(result.name).toBe('KS')
      expect(result.enabled).toBe(true)
      expect(result).not.toHaveProperty('description')
    })
  })

  describe('transformAiKnowledgeSource', () => {
    it('transforms knowledge source', () => {
      const result = transformAiKnowledgeSource({
        id: 1,
        aiKnowledgeSourceConfig: {
          flotoAttachment: { realName: 'doc.pdf' },
        },
        description: 'A document',
        createdTime: 1000,
        inActive: false,
        aiKnowledgeSource: 'file',
        documentType: 'pdf',
      })
      expect(result.name).toBe('doc.pdf')
      expect(result.status).toBe('Indexed')
    })

    it('falls back to name when no attachment', () => {
      const result = transformAiKnowledgeSource({
        id: 1,
        name: 'Test Source',
        createdTime: 1000,
      })
      expect(result.name).toBe('Test Source')
    })

    it('shows Processing status when inActive', () => {
      const result = transformAiKnowledgeSource({
        id: 1,
        inActive: true,
        createdTime: 1000,
      })
      expect(result.status).toBe('Processing')
    })
  })

  describe('transformAiKnowledgeSourceForServer', () => {
    it('transforms with chunk config', () => {
      const result = transformAiKnowledgeSourceForServer({
        maxChunkLength: 500,
        maxChunkOverlap: 50,
        aiKnowledgeSourceConfig: { type: 'FileDocumentConfig' },
      })
      expect(result.aiKnowledgeSourceConfig.chunkConfig.size).toBe(500)
      expect(result.aiKnowledgeSourceConfig.chunkConfig.overlap).toBe(50)
    })
  })

  describe('transformAddAiKnowledgeSourceForServer', () => {
    it('transforms website source', () => {
      const result = transformAddAiKnowledgeSourceForServer({
        aiKnowledgeSetId: '10',
        aiKnowledgeSource: 'website',
        formData: {
          url: 'https://example.com',
          maxUrls: '20',
          depth: '3',
          useSitemap: true,
          deepCrawl: false,
          chunkSize: '500',
          chunkOverlap: '50',
        },
      })
      expect(result.aiKnowledgeSetId).toBe(10)
      expect(result.aiKnowledgeSource).toBe('website')
      expect(result.aiKnowledgeSourceConfig.url).toBe('https://example.com')
      expect(result.aiKnowledgeSourceConfig.maxPages).toBe(20)
    })

    it('passes through non-website data as-is', () => {
      const input = {
        aiKnowledgeSetId: '10',
        aiKnowledgeSource: 'file',
        formData: {},
      }
      const result = transformAddAiKnowledgeSourceForServer(input)
      expect(result).toEqual(input)
    })
  })

  describe('transformAiKnowledgeSetTree', () => {
    it('transforms tree with children', () => {
      const result = transformAiKnowledgeSetTree([
        {
          node: { id: 1, name: 'Folder' },
          childrens: [{ node: { id: 10, name: 'Set 1' }, childrens: [] }],
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('parent_1')
      expect(result[0].isFolder).toBe(true)
      expect(result[0].children).toHaveLength(1)
      expect(result[0].children[0].id).toBe(10)
      expect(result[0].children[0].isFolder).toBe(false)
    })

    it('returns empty array for null input', () => {
      expect(transformAiKnowledgeSetTree(null)).toEqual([])
    })

    it('wraps single object in array', () => {
      const result = transformAiKnowledgeSetTree({
        node: { id: 1, name: 'Root' },
        childrens: [],
      })
      expect(result).toHaveLength(1)
    })
  })

  describe('transformAiKnowledgeChunk', () => {
    it('transforms chunk', () => {
      const result = transformAiKnowledgeChunk({
        index: 0,
        content: 'Hello world',
        charCount: 11,
      })
      expect(result.index).toBe(0)
      expect(result.content).toBe('Hello world')
      expect(result.charCount).toBe(11)
    })
  })

  describe('transformQualificationOption', () => {
    it('transforms option with qualification', () => {
      const result = transformQualificationOption({
        id: 1,
        systemName: 'Open',
        qualification: {
          paramName: 'status',
          quals: [{ leftOperand: { key: 'statusId' } }],
        },
      })
      expect(result.id).toBe(1)
      expect(result.text).toBe('Open')
      expect(result.qualification.paramName).toBe('statusId')
    })

    it('handles no qualification', () => {
      const result = transformQualificationOption({
        name: 'Test',
        key: 'test-key',
      })
      expect(result.text).toBe('Test')
      expect(result.value).toBe('test-key')
      expect(result.qualification).toBeNull()
      expect(result.qualifications).toEqual([])
    })

    it('falls back through name fields', () => {
      const result = transformQualificationOption({
        displayName: 'Display',
        id: 5,
      })
      expect(result.text).toBe('Display')
    })
  })

  describe('transformAiDashboardData', () => {
    it('transforms dashboard with kpis and widgets', () => {
      const result = transformAiDashboardData({
        kpis: [{ kpi: { id: 1, name: 'KPI1' }, value: 42 }],
        widgets: [
          {
            widget: { id: 1, name: 'Chart1', visualizationType: 'bar' },
            table: {
              groupList: [
                {
                  columnList: [{ data: ['Jan', 'Feb'] }, { title: 'Series1', data: [10, 20] }],
                },
              ],
            },
          },
        ],
      })
      expect(result.kpis).toHaveLength(1)
      expect(result.kpis[0].value).toBe(42)
      expect(result.widgets).toHaveLength(1)
      expect(result.widgets[0].chartData.xAxis.keys).toEqual(['Jan', 'Feb'])
    })

    it('handles empty data', () => {
      const result = transformAiDashboardData({})
      expect(result.kpis).toEqual([])
      expect(result.widgets).toEqual([])
    })
  })

  describe('transformGroupedSearchResults', () => {
    it('groups results by source type', () => {
      const result = transformGroupedSearchResults({
        objectList: [
          { metadata: { source_type: 'website', base_url: 'https://example.com' } },
          { metadata: { source_type: 'website', base_url: 'https://example.com' }, score: 0.9 },
          { metadata: { source_type: 'floto_file', file_name: 'doc.pdf' } },
          { metadata: { entity_type: 'knowledge', name: 'KB Article' } },
          { metadata: {} },
        ],
      })
      expect(result.length).toBeGreaterThanOrEqual(3)
    })

    it('handles empty objectList', () => {
      const result = transformGroupedSearchResults({})
      expect(result).toEqual([])
    })

    it('exposes knowledge id (label) and subject separately for the pill', () => {
      const result = transformGroupedSearchResults({
        objectList: [
          {
            metadata: {
              entity_type: 'knowledge',
              name: 'KB-1',
              subject: 'laptop not working solution',
            },
          },
        ],
      })
      const kb = result.find((g) => g.isKnowledge)
      expect(kb.label).toBe('KB-1')
      expect(kb.subject).toBe('laptop not working solution')
    })
  })

  describe('AI_TEXT_INTELLIGENCE key maps', () => {
    it('forward map has expected keys', () => {
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('summarizer')
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('sentimentAnalysis')
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('toneEnhancer')
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('autoResponse')
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('solutionAssist')
      expect(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).toHaveProperty('similarity')
    })

    it('reverse map exists and is an object', () => {
      expect(typeof STORE_TO_API_KEYS).toBe('object')
      expect(Object.keys(STORE_TO_API_KEYS).length).toBeGreaterThan(0)
    })
  })
})
