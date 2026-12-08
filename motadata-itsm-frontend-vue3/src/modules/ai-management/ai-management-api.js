import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { getRootPluaralTranslator, getRootTranslator } from '@/utils/get-module-translator'
import api from '@/api'
import {
  transformAiModel,
  transformAiModelForServer,
  transformAiSimilarity,
  transformAiSimilarityForServer,
  transformEmbeddingHistory,
  transformSummary,
  transformAiAgentVersionHistory,
  transformPiiSupportedData,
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
  transformGroupedSearchResults,
  transformAiDashboardData,
  transformQualificationOption,
  transformAiStudioToolsSupportedData,
} from '@/data/ai-management'
import constants from '@/constants'
import { successToast } from '@ui'
import { token } from '@utils/auth'
import Omit from 'lodash/omit'
import { portalSegment } from '@utils/portal-path'

const __t = getRootTranslator()
const __tc = getRootPluaralTranslator()

export function getAiModelsListApi(moduleName, filters, limit, offset) {
  const quals = []
  if (filters) {
    if ('name' in filters) {
      quals.push(
        buildRelationalQualificationStructure('name', 'contains', filters.name, 'string', 'db')
      )
    }

    if ('enabled' in filters) {
      quals.push(
        buildRelationalQualificationStructure('enabled', 'equal', filters.enabled, 'boolean', 'db')
      )
    }
  }

  return api
    .post(
      `ai-model/${moduleName}/search/byqual`,
      {
        qualDetails: quals.length ? buildFlatQualificationStructure(quals) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiModel),
        total: data.totalCount,
      }
    })
}

export function getAgentsListApi(moduleName, qualDetails, limit, offset) {
  const payload = Object.keys(qualDetails || {}).length > 0 ? { qualDetails } : {}

  return api
    .post(`ai_studio/${moduleName}/search/byqual`, payload, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiModel),
        total: data.totalCount,
      }
    })
}

export function getSupportedDataApi(moduleName) {
  return api
    .get(`${moduleName}/similarity-config/support-data`)
    .then((data) => data.similarityConfigSupportedData)
}

export function getAiStudioToolsSupportedDataApi(params = {}) {
  return api
    .get(`${portalSegment()}ai_studio/tools/supportedData`, {
      params: {
        ...params,
      },
    })
    .then((data) => transformAiStudioToolsSupportedData(data || []))
}

export function getSimilaryConfigParametersApi(moduleName) {
  return api.get(`${moduleName}/similarity-parameters`).then((data) => data.embeddingParameters)
}

export function updateSimilarityConfiParametergApi(moduleName, data) {
  return api
    .patch(
      `${moduleName}/similarity-parameters`,
      {
        embeddingParameters: data,
      },
      {
        message: __t('updated_successfully', {
          resource: __tc('ai_similarity'),
        }),
      }
    )
    .then((data) => data.embeddingParameters)
}

export function getSimilarityConfigApi() {
  return api.get('similarity-config').then((data) => {
    return transformAiSimilarity(data)
  })
}

export function updateAiModelApi(moduleName = constants.AI_AGENT, id, data) {
  return api.patch(`${constants.AI_STUDIO}/${moduleName}/${id}`, transformAiModelForServer(data), {
    message: __t('updated_successfully', { resource: __tc(moduleName) }),
  })
}

export function updateSimilarityConfigApi(data) {
  return api.patch('similarity-config', transformAiSimilarityForServer(data), {
    message: __t('updated_successfully', {
      resource: __tc('ai_similarity'),
    }),
  })
}

export function toggleSimilarityConfigApi(isEnabled) {
  return api.patch(
    'similarity-config',
    {
      enabled: isEnabled,
    },
    {
      message: __t('updated_successfully', {
        resource: __tc('ai_similarity'),
      }),
    }
  )
}

export function toggleAiModelApi(id, data) {
  return api.patch(
    `ai-model/${id}`,
    {
      enabled: data.enabled,
    },
    {
      message: __t('updated_successfully', {
        resource: __tc('ai_model'),
      }),
    }
  )
}

export function deleteAiModelApi(moduleName, ids) {
  return api.delete(`${constants.AI_STUDIO}/${moduleName}/bulk/delete`, {
    data: { objectIds: ids },
    message: __t('archived_successfully', {
      resource: __tc(moduleName),
    }),
  })
}

export function createAiModelApi(data, moduleName = constants.AI_AGENT) {
  return api.post(`${constants.AI_STUDIO}/${moduleName}`, transformAiModelForServer(data), {
    message: __t('created_successfully', {
      resource: __tc(moduleName),
    }),
  })
}

export function cloneAiAgentApi(data, moduleName) {
  const cloneData = Omit(data, [
    'id',
    'uuid',
    'createdTime',
    'updatedTime',
    'createdBy',
    'updatedBy',
  ])

  if (cloneData.name) {
    cloneData.name = `${__t('copy_of_name', { name: cloneData.name })}`
  }

  return api
    .post(`${constants.AI_STUDIO}/${moduleName}`, transformAiModelForServer(cloneData), {
      message: __t('created_successfully', {
        resource: __tc(moduleName),
      }),
    })
    .then(transformAiModel)
}

export function getAiModelApi(moduleName = constants.AI_AGENT, id) {
  return api.get(`${constants.AI_STUDIO}/${moduleName}/${id}`).then(transformAiModel)
}

export function regenerateEmbeddingsApi(models) {
  return api
    .post(
      'generate/embedding',
      {
        models,
      },
      {
        message: __tc('embedding_regeneration_started_successfully'),
      }
    )
    .then((data) => {
      return data
    })
}

export function isProcessRunningApi() {
  return api.get('embedding/isRunning', {})
}

export function getEmbedingHistoryApi(limit, offset) {
  return api
    .post(
      'embedding/history/search/byqual',
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformEmbeddingHistory),
        total: data.totalCount,
      }
    })
}

export function getSummaryApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve('')
  return api.get(`text_intelligence/${model}/${id}/summarizer`).then(transformSummary)
}

export function runSummarizerApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve('')
  return api.post(`text_intelligence/${model}/${id}/summarizer`, {}).then(transformSummary)
}

export function deleteSummaryApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve()
  return api.delete(`text_intelligence/${model}/${id}/summarizer`, {})
}

export function updateSummaryApi(model, id, summary) {
  if (!model || id === undefined || id === null) return Promise.resolve()
  return api.patch(`text_intelligence/${model}/${id}/summarizer`, {
    summary: summary.trim(),
  })
}

export function runResponseGeneratorApi(model, id, conversationType, tone) {
  const payload = { conversationType }

  // Add tone if provided (for dropdown selection)
  if (tone) {
    payload['responseType'] = tone
  }

  return api
    .post(`text_intelligence/${model}/${id}/response_generator`, payload)
    .then((data) => (typeof data?.result === 'string' ? data.result.trim() : ''))
}

export function runSolutionAssistantApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve(null)
  return api.post(`text_intelligence/${model}/${id}/solution_assistant`, {}).then((data) => data)
}

export function runAiToneEnhancerApi(content, style) {
  return api
    .post(`/text_intelligence/tone_enhancer`, {
      content,
      style,
    })
    .then((data) => (typeof data?.result === 'string' ? data.result.trim() : ''))
}

export function retrySentimentApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve(null)
  return api.post(`text_intelligence/${model}/${id}/sentiment`, {}).then((data) => data)
}

export function retrySentimentReasonApi(model, id) {
  if (!model || id === undefined || id === null) return Promise.resolve(null)
  return api.post(`text_intelligence/${model}/${id}/sentiment_reason`, {}).then((data) => data)
}

export function getAiAgentVersionHistoryApi(moduleName, uuid, limit, offset) {
  if (!uuid) {
    return Promise.resolve({ items: [], total: 0 })
  }

  return api
    .get(`ai_studio/${moduleName}/version/${uuid}`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 100 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiAgentVersionHistory).filter(Boolean),
        total: data.totalCount,
      }
    })
}

export function getAiAgentVersionViewApi(moduleName, uuid, version) {
  if (!uuid || !version) {
    return Promise.reject(new Error('UUID and version are required'))
  }

  return api.get(`/ai_studio/${moduleName}/version/${uuid}/${version}`)
}

export function restoreAiAgentVersionApi(moduleName, uuid, version) {
  if (!uuid || !version) {
    return Promise.reject(new Error('UUID and version are required'))
  }

  return api.patch(
    `/ai_studio/${moduleName}/version/restore/${uuid}/${version}`,
    {},
    {
      message: __t('restored_successfully', {
        resource: __tc('version'),
      }),
    }
  )
}

export function getPiiSupportedDataApi(moduleName) {
  return api
    .get(`${constants.AI_STUDIO}/${moduleName}/pii-entities/supporteddata`)
    .then((response) => {
      const data = response.data || response

      if (
        data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        !data.categories &&
        !data.piiCategories
      ) {
        return transformPiiDataFromApi(data)
      }

      if (Array.isArray(data)) {
        return transformPiiDataFromApi(data)
      }

      if (data.categories) {
        return { categories: data.categories }
      }

      if (data.piiCategories) {
        return { categories: data.piiCategories }
      }

      return data
    })
    .catch((error) => {
      console.error('Failed to fetch PII data:', error)
      throw error
    })
}
function transformPiiDataFromApi(apiData) {
  const grouped = {}

  if (Array.isArray(apiData)) {
    apiData.forEach((item) => {
      const rawGroup = item.group || 'Others'
      const key = rawGroup.toLowerCase().replace(/\s+/g, '_')

      if (!grouped[key]) {
        grouped[key] = {
          key,
          titleKey: key,
          title: rawGroup,
          identifiers: [],
        }
      }

      grouped[key].identifiers.push({
        name: item.name || '',
        description: item.description || '',
        group: item.group || rawGroup,
        displayName: item.displayName || '',
      })
    })
  }
  // Handle object format (from dummy data) - keys are category names
  else if (apiData && typeof apiData === 'object') {
    Object.entries(apiData).forEach(([categoryKey, identifiers]) => {
      const key = categoryKey.toLowerCase().replace(/\s+/g, '_')
      const title = categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1)

      grouped[key] = {
        key,
        titleKey: key,
        title,
        identifiers: (identifiers || []).map((item) => ({
          name: item.name || '',
          description: item.description || '',
          group: title,
        })),
      }
    })
  }

  // Convert object → array
  return {
    categories: Object.values(grouped),
  }
}

export function uploadAvatarFileApi(file, moduleName = 'ai_agent') {
  const formData = new FormData()
  formData.append('file', file, file?.name || 'avatar.png')

  const uploadUrl = `/internal/upload/file?event=image_upload&model=${moduleName}`

  return api
    .post(uploadUrl, formData, {
      notify: false,
      loader: true,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      transformRequest: [(data) => data],
    })
    .then((responseData) => {
      return {
        realName: responseData.realName || file.name,
        refFileName: responseData.refFileName,
        id: responseData.id,
        response: responseData,
      }
    })
    .catch((error) => {
      console.error('Error uploading avatar file:', error)
      throw error
    })
}

export function bulkDeleteApi(moduleName, ids) {
  return api
    .delete(`${constants.AI_STUDIO}/${moduleName}/bulk/delete?isPermanentDelete=true`, {
      data: { objectIds: ids },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__t(
            data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
            {
              resource: __tc(moduleName, data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function bulkRestoreApi(moduleName, ids) {
  return api.patch(
    `${constants.AI_STUDIO}/${moduleName}/restore`,
    { objectIds: ids },
    {
      message: __t('restored_successfully', {
        resource: __tc(
          moduleName === constants.AI_KNOWLEDGE_SET
            ? 'collection'
            : moduleName === constants.AI_KNOWLEDGE_SET_FOLDER
              ? 'folder'
              : moduleName,
          ids.length
        ),
      }),
    }
  )
}

export function getQualificationFilterOptionsApi(moduleName, limit = 1000, offset = 0) {
  return api
    .post(
      `${moduleName}/qual/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return (data.objectList || []).map(transformQualificationOption)
    })
}

export function getAiDashboardDataApi(data) {
  return api.post('analytics/ai/dashboard', data).then((data) => transformAiDashboardData(data))
}

// AI Governance Config APIs
export function getAiGovernanceConfigApi() {
  return api
    .get(`ai_studio/${portalSegment()}ai_governance_config`, {
      notify: false,
    })
    .then((data) => transformAiGovernanceConfig(data))
    .catch((error) => {
      console.error('Failed to fetch AI governance config:', error)
      // Return default config on error
      return transformAiGovernanceConfig({})
    })
}

export function updateAiGovernanceConfigApi(data) {
  return api
    .patch('ai_studio/ai_governance_config', transformAiGovernanceConfigForServer(data), {
      message: __t('updated_successfully', {
        resource: __tc('ai_governance_config'),
      }),
    })
    .then((response) => transformAiGovernanceConfig(response))
}

export function createAiFolderApi(data) {
  return api
    .post('ai_studio/ai_knowledge_set_folder', transformAiFolderForServer(data), {
      message: __t('created_successfully', {
        resource: __tc('folder'),
      }),
    })
    .then((data) => transformAiFolder(data))
}

export function getAiFoldersApi(qualDetails, limit, offset) {
  const payload = Object.keys(qualDetails || {}).length > 0 ? { qualDetails } : {}

  return api
    .post('ai_studio/ai_knowledge_set_folder/search/byqual?resolve=true', payload, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiFolder),
        total: data.totalCount,
      }
    })
}

export function getAiFolderApi(id) {
  return api.get(`ai_studio/ai_knowledge_set_folder/${id}`).then((data) => transformAiFolder(data))
}

export function updateAiFolderApi(id, data) {
  return api
    .patch(`ai_studio/ai_knowledge_set_folder/${id}`, transformAiFolderForServer(data), {
      message: __t('updated_successfully', {
        resource: __tc('folder'),
      }),
    })
    .then((data) => transformAiFolder(data))
}

export function deleteAiFolderApi(id, isPermanentDelete = false) {
  return api.delete(`ai_studio/ai_knowledge_set_folder/${id}`, {
    params: { isPermanentDelete },
    message: __t(isPermanentDelete ? 'deleted_successfully' : 'archived_successfully', {
      resource: __tc('folder'),
    }),
  })
}

export function createAiKnowledgeSetApi(data) {
  return api
    .post('ai_studio/ai_knowledgeset', transformAiKnowledgeSetForServer(data), {
      message: __t('created_successfully', {
        resource: __tc('collection'),
      }),
    })
    .then((data) => transformAiKnowledgeSet(data))
}

export function getAiKnowledgeSetApi(id) {
  return api.get(`ai_studio/ai_knowledgeset/${id}`).then((data) => transformAiKnowledgeSet(data))
}

export function updateAiKnowledgeSetApi(id, data) {
  return api
    .patch(`ai_studio/ai_knowledgeset/${id}`, transformAiKnowledgeSetForServer(data), {
      message: __t('updated_successfully', {
        resource: __tc('collection'),
      }),
    })
    .then((data) => transformAiKnowledgeSet(data))
}

export function deleteAiKnowledgeSetApi(id, isPermanentDelete = false) {
  return api.delete(`ai_studio/ai_knowledgeset/${id}`, {
    params: { isPermanentDelete },
    message: __t(isPermanentDelete ? 'deleted_successfully' : 'archived_successfully', {
      resource: __tc('collection'),
    }),
  })
}

export function getAiKnowledgeSourcesApi(collectionId, type, limit, offset) {
  const quals = []
  if (collectionId) {
    quals.push(
      buildRelationalQualificationStructure(
        'aiKnowledgeSetId',
        'equal',
        parseInt(collectionId, 10),
        'integer',
        'db'
      )
    )
  }

  if (type) {
    quals.push(
      buildRelationalQualificationStructure('aiKnowledgeSource', 'equal', type, 'enum', 'db')
    )
  }

  return api
    .post(
      'ai_studio/ai_knowledge/search/byqual',
      {
        qualDetails: quals.length ? buildFlatQualificationStructure(quals) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiKnowledgeSource),
        total: data.totalCount,
      }
    })
}
export function addAiKnowledgeSourceApi(data) {
  return api.post('ai_studio/ai_knowledge', transformAddAiKnowledgeSourceForServer(data), {
    message: __t('created_successfully', {
      resource: __tc('knowledge'),
    }),
  })
}

export function getAiKnowledgeSetsApi(folderId, qualDetails, limit, offset) {
  const quals = []
  if (folderId) {
    quals.push(
      buildRelationalQualificationStructure(
        'folderId',
        'equal',
        parseInt(folderId, 10),
        'integer',
        'db'
      )
    )
  }

  const baseQual = quals.length ? buildFlatQualificationStructure(quals) : undefined

  let finalQual = qualDetails || baseQual

  if (qualDetails && baseQual) {
    // Merge qualDetails with folderId qualification if both exist
    // This assumes qualDetails is already a flat qualification structure
    // or we might need to handle merging more carefully if it's already complex
    finalQual = {
      ...qualDetails,
      quals: [...(qualDetails.quals || []), ...(baseQual.quals || [])],
    }
  }

  const payload = finalQual ? { qualDetails: finalQual } : {}

  return api
    .post('ai_studio/ai_knowledgeset/search/byqual?resolve=true', payload, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiKnowledgeSet),
        total: data.totalCount,
      }
    })
}

export function bulkCreateAiKnowledgeSourceApi(data) {
  return api.post('ai_studio/ai_knowledge/floto_file/bulk/create', data, {
    message: __t('created_successfully', {
      resource: __tc('knowledge', 2),
    }),
  })
}
export function crawlStagedApi(id, data) {
  return api.post(`ai_studio/ai_knowledge/${id}/crawl-staged`, data)
}

export function getAiKnowledgeSetTreeApi(qualDetails) {
  const payload = qualDetails ? { qualDetails } : {}
  return api
    .post('ai_studio/ai_knowledgeset/tree', payload)
    .then((data) => transformAiKnowledgeSetTree(data || []))
}

export function getAiKnowledgeChunksApi(id, limit, offset) {
  return api
    .get(`ai_studio/ai_knowledge/${id}/chunks`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 20 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAiKnowledgeChunk),
        total: data.totalCount || 0,
      }
    })
}

export function recrawlAiKnowledgeApi(id) {
  return api.post(
    `ai_studio/ai_knowledge/${id}/recrawl`,
    {},
    {
      message: __t('sync_started_successfully'),
    }
  )
}

export function retryAiKnowledgeApi(id) {
  return api.post(
    `ai_studio/ai_knowledge/${id}/retry`,
    {},
    {
      message: __t('retry_started_successfully'),
    }
  )
}

export function getWebsitePagesApi(documentId) {
  // TEMPORARY OVERRIDE: Pointing to localhost:6062 for pages fetching
  return api.get(`ai/v1/rag/websites/${documentId}/pages`)
}

export function processStagedPagesApi(documentId, data) {
  return api.post(`ai_studio/ai_knowledge/${documentId}/process-staged`, data, {
    message: __t('updated_successfully', {
      resource: __tc('knowledge'),
    }),
  })
}
export function updateAiKnowledgeApi(id, data) {
  return api.patch(`ai_studio/ai_knowledge/${id}`, transformAiKnowledgeSourceForServer(data), {
    message: __t('updated_successfully', {
      resource: __tc('knowledge'),
    }),
  })
}

export function removeKbArticlesFromAiKnowledgeApi(aiKnowledgeId, kbIds) {
  return api.delete(`ai_studio/ai_knowledge/${aiKnowledgeId}/kb-articles`, {
    data: { objectIds: kbIds },
    message: __t('deleted_successfully', {
      resource: __tc('article'),
    }),
  })
}

export function addKbArticlesToAiKnowledgeSetApi(setId, kbIds) {
  return api.post(
    `ai_studio/ai_knowledgeset/${setId}/kb-articles`,
    { objectIds: kbIds },
    {
      message: __t('created_successfully', {
        resource: __tc('article'),
      }),
    }
  )
}

export function getAiKnowledgeApi(id) {
  return api.get(`ai_studio/ai_knowledge/${id}`).then(transformAiKnowledgeSource)
}

export function deleteAiKnowledgeApi(id, isPermanentDelete = false) {
  return api.delete(`ai_studio/ai_knowledge/${id}`, {
    params: { isPermanentDelete },
    message: __t(isPermanentDelete ? 'deleted_successfully' : 'archived_successfully', {
      resource: __tc('knowledge'),
    }),
  })
}

export function bulkDeleteAiKnowledgeApi(ids, isPermanentDelete = true) {
  return api.delete(`ai_studio/ai_knowledge/bulk/delete`, {
    params: { isPermanentDelete },
    data: { objectIds: ids },
    message: __t('deleted_successfully', {
      resource: __tc('knowledge', ids.length),
    }),
  })
}

export function searchAiKnowledgeSetApi(datasetId, data) {
  return api
    .post(`ai_studio/ai_knowledgeset/${datasetId}/search`, data)
    .then(transformGroupedSearchResults)
}

export function createAiKnowledgeScheduleApi(aiKnowledgeId, data) {
  return api.post(`ai_studio/ai_knowledge/${aiKnowledgeId}/schedule`, data, {
    message: __t('created_successfully', {
      resource: __tc('schedule'),
    }),
  })
}

export function updateAiKnowledgeScheduleApi(aiKnowledgeId, data) {
  return api.patch(`ai_studio/ai_knowledge/${aiKnowledgeId}/schedule`, data, {
    message: __t('updated_successfully', {
      resource: __tc('schedule'),
    }),
  })
}

export function getAiKnowledgeScheduleApi(aiKnowledgeId) {
  return api.get(`ai_studio/ai_knowledge/${aiKnowledgeId}/schedule`, {
    notify: false,
  })
}

export function deleteAiKnowledgeScheduleApi(aiKnowledgeId) {
  return api.delete(`ai_studio/ai_knowledge/${aiKnowledgeId}/schedule`, {
    message: __t('deleted_successfully', {
      resource: __tc('schedule'),
    }),
  })
}

export function buildSecureImageUrl(refFileName) {
  if (!refFileName) return null
  return `/api/download/file/${refFileName}?isViewOnly=true&mid=${token()}`
}

export function getMyAgentsApi() {
  return api
    .get('ai_studio/ai_agent/my', { params: { offset: 0, size: 100 } })
    .then((data) => ((data && data.objectList) || []).map(transformAiModel))
}

export function getMyTeamsApi() {
  return api
    .get('ai_studio/ai_team/my', { params: { offset: 0, size: 100 } })
    .then((data) => ((data && data.objectList) || []).map(transformAiModel))
}

export function getCportalMyTeamsApi() {
  return api
    .get('ai_studio/cportal/ai_team/my', { params: { offset: 0, size: 100 } })
    .then((data) => ((data && data.objectList) || []).map(transformAiModel))
}
