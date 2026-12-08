import api from '@/api'
import {
  transformSyncRuleForServer,
  transformSyncRule,
  transformSyncRuleForList,
} from '@/data/sync-rule'
import { transformSupportData } from '@/data/workflow'
import { getRootTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __rootT = getRootTranslator()

export function getSupportDataApi(moduleName, parentId) {
  return api.get(`${moduleName}/workflow/supportedData`).then(transformSupportData)
}

export function createSyncRuleApi(moduleName, parentId, data) {
  return api.post(`${moduleName}/${parentId}/syncrule`, transformSyncRuleForServer(data), {
    message: __rootT('created_successfully', { resource: __rootT('sync_rule') }),
  })
}

export function getSyncRuleApi(id) {
  return api.get(`/syncrule/${id}`).then((data) => transformSyncRule(data))
}

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getSyncRulesApi(qualificationFactors, limit, offset) {
  return api
    .post(
      `/${qualificationFactors.moduleName}/${qualificationFactors.parentId}/syncrule/search/byqual`,
      { qualDetails: buildQualifications(qualificationFactors) },
      { params: { offset: offset || 0, size: limit === undefined ? 1000 : limit }, notify: false }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSyncRuleForList),
        total: data.totalCount,
      }
    })
}

export function updateSyncRuleApi(data) {
  return api.patch(`/syncrule/${data.id}`, transformSyncRuleForServer(data), {
    message: __rootT('saved_successfully', { resource: __rootT('sync_rule') }),
  })
}

export function bulkUpdateSyncRuleApi(moduleName, items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`${moduleName}/syncrule/bulk/update`, payload, {
    message: __rootT('saved_successfully', { resource: __rootT('sync_rule') }),
  })
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/syncrule/${id}`, data, {
      message: __rootT('updated_successfully', { resource: __rootT('sync_rule') }),
    })
    .then((data) => transformSyncRule(data))
}

export function deleteSyncRuleApi(id) {
  return api.delete(`/syncrule/${id}`, {
    message: __rootT('deleted_successfully', { resource: __rootT('sync_rule') }),
  })
}
