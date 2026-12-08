import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'
import Constants from '@/constants'
import { generateId } from '@/utils/id'
import {
  buildImageUrlFromRefFileName,
  transformAttachment,
  transformAttachmentForServer,
} from '@data/attachment'
import { formatDateTime } from '@/utils/date'

export function transformAiModel(aiModel) {
  const iconAttachment = aiModel.iconAttachment ? transformAttachment(aiModel.iconAttachment) : null

  let avatar = aiModel.avatar || null
  if (!avatar && iconAttachment) {
    avatar =
      iconAttachment.previewUrl ||
      iconAttachment.url ||
      (iconAttachment.refFileName ? buildImageUrlFromRefFileName(iconAttachment.refFileName) : null)
  }

  return {
    id: aiModel.id,
    uuid: aiModel.uuid,
    name: aiModel.name,
    enabled: aiModel.enabled ?? !aiModel.inActive,
    description: aiModel.description,
    modelProviderId: aiModel.modelProviderId,
    canEdit: aiModel.updatebleOob,
    canDelete: aiModel.deleteableOob,
    modelType: aiModel.modelType,
    tags: aiModel.tags || [],
    avatar,
    iconAttachment,
    icon: aiModel.icon || null,
    createdById: aiModel.createdById,
    createdTime: aiModel.createdTime,
    versionStatus: aiModel.versionStatus || (aiModel.enabled ? 'published' : 'draft'),
    removed: aiModel.removed || false,
    // Access Control
    accessLevel: aiModel.accessLevel,
    groupIds: aiModel.groupIds ?? [],
    userIds: aiModel.userIds ?? [],

    // Operating Principles
    persona: aiModel.persona || '',
    goal: aiModel.goal || '',
    instruction: aiModel.instruction || '',

    // Agent assignments
    members: Array.isArray(aiModel.members)
      ? aiModel.members.map((member) => ({
          memberUuid: member.memberUuid,
          role: member.role || '',
          guid: member.guid || generateId(),
        }))
      : [],

    // Manager Agent
    managerName: aiModel.managerName || '',
    managerPersona: aiModel.managerPersona || '',
    managerModelProvider: aiModel.managerModelProvider || '',
    managerModelName: aiModel.managerModelName || '',
    managerGoal: aiModel.managerGoal || '',
    managerInstructions: aiModel.managerInstructions || '',

    // Knowledge & Tools
    aiKnowledgeRetrievalConfig: {
      aiKnowledgeSetIds: Array.isArray(aiModel.aiKnowledgeRetrievalConfig?.aiKnowledgeSetIds)
        ? aiModel.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds
        : Array.isArray(aiModel.documentInfo?.aiKnowledgeSetIds)
          ? aiModel.documentInfo.aiKnowledgeSetIds
          : Array.isArray(aiModel.knowledgeCollections)
            ? aiModel.knowledgeCollections
            : [],
      topK: aiModel.aiKnowledgeRetrievalConfig?.topK ?? aiModel.documentInfo?.topK ?? aiModel.topK,
      vectorScore:
        aiModel.aiKnowledgeRetrievalConfig?.vectorScore ??
        aiModel.documentInfo?.vectorScore ??
        aiModel.scopeThreshold,
    },
    tools: aiModel.tools || [],
    // Interactive Actions
    welcomeMessage: aiModel.welcomeMessage || '',
    suggestedActions: Array.isArray(aiModel.suggestedActions) ? aiModel.suggestedActions : [],
    // Responsible AI
    restrictedWords: Array.isArray(aiModel.restrictedWords) ? aiModel.restrictedWords : [],
    restrictedTopics: Array.isArray(aiModel.restrictedTopics) ? aiModel.restrictedTopics : [],
    guardrailsInstruction: aiModel.guardrailsInstruction || '',
    piiConfig: {
      enabled: aiModel.piiConfig?.enabled,
      entities: aiModel.piiConfig?.entities || [],
    },
  }
}

// The rail arrives composed: the server declares each pane on the module's own def file, so
// order, nesting and sections are decided where the tools are. This only normalises field names
// and flattens the panes into the shape the drawer renders.
const normalizeTool = (tool, moduleKey) => {
  if (!tool || typeof tool !== 'object') return null
  const id = tool.id || tool.identifier || tool.key
  const name = tool.name || tool.displayName || tool.label
  if (!id || !name) return null
  return {
    id,
    name,
    description: tool.description || '',
    icon: tool.icon || 'wrench',
    group: tool.group || 'General',
    module: moduleKey,
    notShownToUser: tool.notShownToUser || [],
  }
}

export function transformAiStudioToolsSupportedData(data = []) {
  const toolsByModule = {}
  const groupsByModule = {}
  const modules = []

  const leaf = (pane, parentKey) => {
    if (!pane || !pane.key) return null
    const groups = (pane.groups || [])
      .map((group) => ({
        name: group.name,
        tools: (group.tools || []).map((tool) => normalizeTool(tool, pane.key)).filter(Boolean),
      }))
      .filter((group) => group.tools.length > 0)
    if (!groups.length) return null

    groupsByModule[pane.key] = groups
    toolsByModule[pane.key] = groups.flatMap((group) => group.tools)
    const entry = { key: pane.key, name: pane.key, toolCount: toolsByModule[pane.key].length }
    if (parentKey) entry.parentKey = parentKey
    return entry
  }

  ;(Array.isArray(data) ? data : []).forEach((pane) => {
    if (!pane) return
    if (Array.isArray(pane.children) && pane.children.length) {
      const children = pane.children.map((child) => leaf(child, pane.key)).filter(Boolean)
      if (!children.length) return
      modules.push({
        key: pane.key,
        name: pane.key,
        toolCount: children.reduce((sum, child) => sum + child.toolCount, 0),
        isParent: true,
        childKeys: children.map((child) => child.key),
      })
      modules.push(...children)
      return
    }
    const entry = leaf(pane)
    if (entry) modules.push(entry)
  })

  return { modules, toolsByModule, groupsByModule }
}

export function transformAiAgentVersionHistory(history) {
  if (!history) {
    return null
  }

  return {
    id: history.id,
    version: history.version,
    updatedTime: history.updatedTime || null,
    userId: history.publishedBy || history.updatedById || null,
    userName: history.updatedByName || '',
    versionStatus: history.versionStatus || null,
    isCurrent: history.versionStatus === 'PUBLISHED' || history.versionStatus === 1 || false,
  }
}

export function transformAiModelForServer(data = {}) {
  const transformedProps = [
    'apiKey',
    'members',
    'suggestedActions',
    'aiKnowledgeRetrievalConfig',
    'iconAttachment',
    'piiConfig',
  ]
  const obj = {}

  Object.keys(data).forEach((paramName) => {
    if (transformedProps.includes(paramName)) {
      return
    }

    const value = data[paramName]

    if (
      [
        'tags',
        'groupIds',
        'userIds',
        'tools',
        'restrictedWords',
        'restrictedTopics',
        'piiPatterns',
      ].includes(paramName)
    ) {
      obj[paramName] = Array.isArray(value) ? value : []
    } else {
      obj[paramName] = value
    }
  })

  if ('agentAssignments' in data) {
    obj.agentAssignments = Array.isArray(data.agentAssignments)
      ? data.agentAssignments
          .filter((assignment) => assignment && assignment.agentId)
          .map((assignment) => ({
            agentId: assignment.agentId,
            agentRole: assignment.agentRole || '',
          }))
      : []
  }

  if ('suggestedActions' in data) {
    obj.suggestedActions = Array.isArray(data.suggestedActions)
      ? data.suggestedActions
          .filter((action) => action && (action.actionName || action.prompt))
          .map((action) => ({
            actionName: action.actionName || '',
            prompt: action.prompt || '',
          }))
      : []
  }

  if ('description' in data) {
    obj.description = data.description || ''
  }

  if ('aiKnowledgeRetrievalConfig' in data) {
    const info = data.aiKnowledgeRetrievalConfig || {}
    obj.aiKnowledgeRetrievalConfig = {
      aiKnowledgeSetIds: Array.isArray(info.aiKnowledgeSetIds) ? info.aiKnowledgeSetIds : [],
      topK: info.topK,
      vectorScore: info.vectorScore,
    }
  }

  if ('members' in data) {
    obj.members = Array.isArray(data.members)
      ? data.members
          .filter((member) => member && member.memberUuid)
          .map((member) => ({
            memberUuid: member.memberUuid,
            role: member.role || '',
            aiAgentType: 'agent',
          }))
      : []
  }

  if ('iconAttachment' in data) {
    obj.iconAttachment =
      data.iconAttachment && data.iconAttachment.refFileName
        ? transformAttachmentForServer(data.iconAttachment)
        : null
  }

  if ('piiConfig' in data) {
    const piiConfig = data.piiConfig || {}
    obj.piiConfig = {
      enabled: piiConfig.enabled ?? false,
      entities: Array.isArray(piiConfig.entities) ? piiConfig.entities : [],
    }
  }

  return obj
}

export function transformAiSimilarity(aiSimilarity) {
  return {
    id: aiSimilarity.id,
    enabled: aiSimilarity.enabled,
    model: aiSimilarity.model,
    resultCount: aiSimilarity.resultCount,
    similarityScore: aiSimilarity.similarityScore,
    aiModel: aiSimilarity.aiModelId,
  }
}

export function transformAiSimilarityForServer(data) {
  return {
    aiModelId: data.aiModel,
    enabled: data.enabled,
    model: Array.isArray(data.model) ? data.model : Object.keys(data.model),
    resultCount: data.resultCount,
    similarityScore: data.similarityScore,
  }
}

export function transformPiiSupportedData(data) {
  return {
    categories: (data.categories || []).map((category) => ({
      key: category.key,
      titleKey: category.titleKey,
      title: category.title,
      identifiers: (category.identifiers || []).map((identifier) => ({
        id: identifier.id,
        name: identifier.name,
        example: identifier.example,
        category: identifier.category,
      })),
    })),
  }
}

export function transformEmbeddingHistory(data) {
  return {
    id: data.id,
    userId: data.userId,
    aiModelProvider: data.aiModelProvider,
    modelName: data.modelName,
    date: data.generatedDate,
    moduleName: data.refModel,
    status: data.success,
    remarks: data.remarks,
  }
}

// --- AI Text Intelligence (feature toggles) ---
// API key -> Store key mapping
export const AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS = {
  summarizer: Constants.AI_SUMMARIZER,
  sentimentAnalysis: Constants.AI_SENTIMENT_ANALYSIS,
  toneEnhancer: Constants.AI_TONE_ENHANCER,
  autoResponse: Constants.AI_RESPONSE_GENERATOR,
  solutionAssist: Constants.AI_SOLUTION_ASSISTANT,
  similarity: Constants.AI_SIMILARITY,
}

// Store key -> API key mapping (reverse)
export const STORE_TO_API_KEYS = {
  [Constants.AI_SUMMARIZER]: 'summarizer',
  [Constants.AI_SENTIMENT_ANALYSIS]: 'sentimentAnalysis',
  [Constants.AI_TONE_ENHANCER]: 'toneEnhancer',
  [Constants.AI_RESPONSE_GENERATOR]: 'autoResponse',
  [Constants.AI_SOLUTION_ASSISTANT]: 'solutionAssist',
  [Constants.AI_SIMILARITY]: 'similarity',
}

export function transformAiTextIntelligenceConfig(data) {
  if (typeof data === 'boolean') return { enabled: data }
  if (data && typeof data === 'object') return { enabled: !!data.enabled }
  return { enabled: false }
}

export function transformAiTextIntelligenceConfigForServer(config) {
  return { enabled: !!config?.enabled }
}

export function transformAiTextIntelligenceAppConfig(appConfig) {
  if (!appConfig || typeof appConfig !== 'object') return {}
  const out = {}
  Object.keys(AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS).forEach((apiKey) => {
    if (Object.prototype.hasOwnProperty.call(appConfig, apiKey)) {
      const storeKey = AI_TEXT_INTELLIGENCE_API_TO_STORE_KEYS[apiKey]
      out[storeKey] = transformAiTextIntelligenceConfig(appConfig[apiKey])
    }
  })
  return out
}

export function transformSummary(data) {
  return {
    summary: data.summary,
    generatedBy: data.summaryGeneratedBy,
    generatedDate: data.summaryGeneratedTime,
    updatedBy: data.summaryUpdatedBy,
    updatedDate: data.summaryUpdatedTime,
  }
}

const STANDARD_RETENTION_PERIODS = [30, 90, 180]

function daysToRetentionPeriod(days) {
  if (!days || days <= 0) return { period: '90', customDays: null }

  if (STANDARD_RETENTION_PERIODS.includes(days)) {
    return { period: String(days), customDays: null }
  }

  return { period: 'custom', customDays: days }
}

function retentionPeriodToDays(period, customDays) {
  if (STANDARD_RETENTION_PERIODS.includes(parseInt(period, 10))) {
    return parseInt(period, 10)
  }

  if (period === 'custom') {
    const days = parseInt(customDays, 10)
    if (isNaN(days) || days < 1 || days > 365) {
      return 90
    }
    return days
  }

  return 90
}

// AI Governance Config Transformers
export function transformAiGovernanceConfig(data) {
  const memoryRetention = daysToRetentionPeriod(data.memoryRetentionDays)
  const sessionRetention = daysToRetentionPeriod(data.sessionRetentionDays)

  return {
    enable: data.enable ?? false,
    activePortalType: data.activePortalType || null,
    memoryRetentionPeriod: memoryRetention.period,
    customMemoryRetentionDays: memoryRetention.customDays,
    chatHistoryRetentionPeriod: sessionRetention.period,
    customChatHistoryRetentionDays: sessionRetention.customDays,
    modelAccessPolicyMode: data.modelAccessPolicyMode || 'blocked',
    blockedModels: Array.isArray(data.blockedModels) ? data.blockedModels : [],
    disableTools: Array.isArray(data.disableTools)
      ? data.disableTools
      : Array.isArray(data.disabledTools)
        ? data.disabledTools
        : [],
    piiConfig: {
      enabled: data.piiConfig?.enabled ?? false,
      entities: Array.isArray(data.piiConfig?.entities) ? data.piiConfig.entities : [],
    },
    topicConfig: {
      enabled: data.topicConfig?.enabled ?? false,
      topics: Array.isArray(data.topicConfig?.topics) ? data.topicConfig.topics : [],
    },
    blockedWordsConfig: {
      enabled: data.blockedWordsConfig?.enabled ?? false,
      blockedWords: Array.isArray(data.blockedWordsConfig?.blockedWords)
        ? data.blockedWordsConfig.blockedWords
        : [],
    },
  }
}

export function transformAiGovernanceConfigForServer(data) {
  const result = {}

  if ('enable' in data) result.enable = !!data.enable
  if ('activePortalType' in data) {
    result.activePortalType = data.activePortalType === '' ? null : data.activePortalType
  }

  if ('memoryRetentionPeriod' in data || 'customMemoryRetentionDays' in data) {
    result.memoryRetentionDays = retentionPeriodToDays(
      data.memoryRetentionPeriod,
      data.customMemoryRetentionDays
    )
  }

  if ('chatHistoryRetentionPeriod' in data || 'customChatHistoryRetentionDays' in data) {
    result.sessionRetentionDays = retentionPeriodToDays(
      data.chatHistoryRetentionPeriod,
      data.customChatHistoryRetentionDays
    )
  }
  if ('modelAccessPolicyMode' in data) result.modelAccessPolicyMode = data.modelAccessPolicyMode
  if ('blockedModels' in data)
    result.blockedModels = Array.isArray(data.blockedModels) ? data.blockedModels : []
  if ('disableTools' in data || 'disabledTools' in data) {
    result.disableTools = Array.isArray(data.disableTools)
      ? data.disableTools
      : Array.isArray(data.disabledTools)
        ? data.disabledTools
        : []
  }

  if ('piiConfig' in data) {
    const piiConfig = data.piiConfig || {}
    result.piiConfig = {
      enabled: piiConfig.enabled ?? false,
      entities: Array.isArray(piiConfig.entities) ? piiConfig.entities : [],
    }
  }

  if ('topicConfig' in data) {
    const topicConfig = data.topicConfig || {}
    result.topicConfig = {
      enabled: topicConfig.enabled ?? false,
      topics: Array.isArray(topicConfig.topics) ? topicConfig.topics : [],
    }
  }

  if ('blockedWordsConfig' in data) {
    const blockedWordsConfig = data.blockedWordsConfig || {}
    result.blockedWordsConfig = {
      enabled: blockedWordsConfig.enabled ?? false,
      blockedWords: Array.isArray(blockedWordsConfig.blockedWords)
        ? blockedWordsConfig.blockedWords
        : [],
    }
  }

  return result
}

export function transformAiFolder(folder) {
  return {
    id: folder.id,
    name: folder.name,
    description: folder.description,
    aiKnowledgeSetCount: folder.aiKnowledgeSetCount || 0,
    accessLevel: folder.accessLevel,
    companyIds: folder.companyIds || [],
    groupIds: folder.groupIds || [],
    userIds: folder.userIds || [],
    createdTime: folder.createdTime,
    updatedTime: folder.updatedTime,
    createdBy: folder.createdBy,
  }
}

export function transformAiFolderForServer(folder) {
  return {
    name: folder.name,
    description: folder.description,
    accessLevel: folder.accessLevel,
    companyIds: folder.companyIds || [],
    groupIds: folder.groupIds || [],
    userIds: folder.userIds || [],
  }
}

export function transformAiKnowledgeSet(data) {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    folderId: data.folderId,
    totalKb: data.totalKb || 0,
    totalWebsite: data.totalWebsite || 0,
    totalFile: data.totalFile || 0,
    agentsCount: data.agentsCount || 0,
    enabled: data.enabled,
  }
}

export function transformAiKnowledgeSetForServer(data) {
  const result = {}
  if ('name' in data) result.name = data.name
  if ('description' in data) result.description = data.description
  if ('folderId' in data) result.folderId = data.folderId
  if ('enabled' in data) result.enabled = data.enabled
  return result
}

export function transformAiKnowledgeSource(data) {
  const fileName =
    data.aiKnowledgeSourceConfig?.flotoAttachment?.realName ||
    data.name ||
    data.fileName ||
    data.url ||
    '---'
  return {
    id: data.id,
    name: fileName,
    fileName: fileName,
    url: fileName,
    description: data.description || '---',
    folder: data.folderName || data.folder || '---',
    author: data.author || data.createdBy || '---',
    createdAt: data.createdTime,
    updatedAt: data.updatedTime || data.createdTime,
    updatedTime: data.updatedTime,
    createdTime: data.createdTime,
    lastAiKnowledgeProcessingStatus: data.lastAiKnowledgeProcessingStatus,
    lastSync: formatDateTime(data.createdTime, 'DD/MM/YYYY HH:mm'),
    status: data.inActive ? 'Processing' : 'Indexed',
    aiKnowledgeSource: data.aiKnowledgeSource,
    documentType: data.documentType,
    aiKnowledgeSourceConfig: data.aiKnowledgeSourceConfig,
    inActive: data.inActive,
  }
}

export function transformAiKnowledgeSourceForServer(data) {
  return {
    aiKnowledgeSourceConfig: {
      ...data.aiKnowledgeSourceConfig,
      chunkConfig: {
        ...data.aiKnowledgeSourceConfig?.chunkConfig,
        size: data.maxChunkLength,
        overlap: data.maxChunkOverlap,
      },
    },
  }
}

export function transformAddAiKnowledgeSourceForServer(data) {
  const { aiKnowledgeSetId, aiKnowledgeSource, formData } = data

  if (aiKnowledgeSource === 'website') {
    return {
      aiKnowledgeSetId: parseInt(aiKnowledgeSetId, 10),
      aiKnowledgeSource: 'website',
      aiKnowledgeSourceConfig: {
        url: formData.url,
        selectedPages: [],
        type: 'WebsiteDocumentConfig',
        maxPages: parseInt(formData.maxUrls, 10) || 10,
        maxDepth: parseInt(formData.depth, 10) || 2,
        useSitemap: formData.useSitemap,
        deepCrawl: formData.deepCrawl,
        chunkConfig: {
          method: 'MarkdownChunker',
          size: parseInt(formData.chunkSize, 10) || 1000,
          overlap: parseInt(formData.chunkOverlap, 10) || 100,
        },
      },
    }
  }

  return data
}

export function transformGroupedSearchResults(data) {
  const objectList = data?.objectList || []
  const groups = new Map()

  objectList.forEach((result) => {
    let groupKey = ''
    let groupLabel = ''
    let groupSubject = ''
    let isKnowledge = false
    const sourceType = result.metadata?.source_type || result.metadata?.entity_type

    if (sourceType === 'website') {
      groupKey = result.metadata?.base_url || result.metadata?.source_url || 'unknown_website'
      groupLabel = groupKey
    } else if (sourceType === 'floto_file') {
      groupKey = result.metadata?.file_name || 'unknown_file'
      groupLabel = groupKey
    } else if (result.metadata?.entity_type === 'knowledge') {
      groupKey = 'knowledge_base'
      groupLabel = result.metadata.name // clean display id (e.g. "KB-1")
      groupSubject = result.metadata.subject || ''
      isKnowledge = true
    } else {
      groupKey = 'other'
      groupLabel = 'other' // Use key for i18n
    }

    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        label: groupLabel,
        subject: groupSubject,
        isKnowledge,
        sourceType: sourceType,
        items: [],
        maxScore: 0,
      })
    }
    const group = groups.get(groupKey)
    group.items.push(result)

    const currentScore = result.metadata?.relevance_score || result.score || 0
    if (currentScore > group.maxScore) {
      group.maxScore = currentScore
    }
  })

  return Array.from(groups.values())
}

export function transformAiKnowledgeSetTree(data, level = 0) {
  if (!data || typeof data !== 'object') {
    return []
  }

  const items = Array.isArray(data) ? data : [data]

  return items.map((item) => {
    const node = item.node || {}
    const isFolder = level === 0
    const hasChildren = Array.isArray(item.childrens) && item.childrens.length > 0
    return {
      // Use a prefixed ID for parents to avoid collisions with child IDs,
      // as parents are not selectable anyway.
      id: isFolder ? `parent_${node.id}` : node.id,
      name: node.name,
      isFolder,
      icon: isFolder ? 'folder' : undefined,
      children: hasChildren ? transformAiKnowledgeSetTree(item.childrens, level + 1) : undefined,
    }
  })
}

export function transformAiKnowledgeChunk(item) {
  return {
    index: item.index,
    content: item.content,
    charCount: item.charCount,
  }
}

export function transformQualificationOption(item) {
  const qualification = item.qualification
    ? {
        ...item.qualification,
        paramName: item.qualification.quals?.[0]?.leftOperand?.key || item.qualification.paramName,
      }
    : null

  return {
    text: item.systemName || item.name || item.displayName || item.title || '',
    value: item.id || item.key || '',
    id: item.id || item.key || '',
    name: item.systemName || item.name || item.displayName || item.title || '',
    systemName: item.systemName,
    qualification: qualification,
    qualifications: qualification ? [qualification] : [],
  }
}

/**
 * Transforms AI Dashboard API response
 * @param {Object} data - Raw API response
 * @returns {Object} Transformed data with formatted KPIs and processed widgets
 */
export function transformAiDashboardData(data) {
  const kpis = (data?.kpis || []).map((kpiItem) => {
    return {
      id: kpiItem.kpi?.id,
      name: kpiItem.kpi?.name,
      value: kpiItem.value || 0,
      raw: kpiItem,
    }
  })

  const widgets = (data?.widgets || []).map((widgetItem) => {
    const widget = widgetItem.widget || {}
    const table = widgetItem.table || {}
    const group = table.groupList?.[0] || {}
    const columnList = group.columnList || []

    const xAxis = { keys: columnList[0]?.data || [] }
    const datasets = []

    // Support multiple datasets (e.g., stacked charts or multi-series charts)
    for (let i = 1; i < columnList.length; i++) {
      datasets.push({
        title: columnList[i].title,
        values: columnList[i].data || [],
      })
    }

    return {
      id: widget.id,
      name: widget.name,
      visualizationType: widget.visualizationType,
      chartData: { xAxis, yAxis: { datasets } },
      raw: widgetItem,
    }
  })

  return { kpis, widgets }
}
