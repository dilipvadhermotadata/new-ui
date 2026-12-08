import api from '@api'
import { getRootTranslator, getModulePluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformDeclinePatch, transformDeclinePatchForServer } from '@data/decline-patch'
import moduleConfig from '../config'
const __rootT = getRootTranslator()
const __mtcp = getModulePluaralTranslator(moduleConfig.translationKey)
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
export function getDeclinePatchApi(filter, limit, offset) {
  return api
    .post(
      'declinePatchConfig/search/byqual',
      {
        qualDetails: filter.name ? buildQualifications(filter) : undefined,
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
        items: (data.objectList || []).map(transformDeclinePatch) || [],
        total: data.totalCount,
      }
    })
}

export function createDeclinePatchApi(data) {
  return api
    .post(`/declinePatchConfig`, transformDeclinePatchForServer(data), {
      message: __rootT('added_successfully', {
        resource: __mtcp('decline_policy'),
      }),
    })
    .then(transformDeclinePatch)
}

export function updateDeclinePatchApi(data) {
  return api
    .patch(`/declinePatchConfig/${data.id}`, transformDeclinePatchForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __mtcp('decline_policy'),
      }),
    })
    .then(transformDeclinePatch)
}

export function deleteDeclinePatchApi(id) {
  return api.delete(`/declinePatchConfig/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __mtcp('decline_policy'),
    }),
  })
}
