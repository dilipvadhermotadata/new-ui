import api from '@api'

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformApiIntegration, transformApiIntegrationForServer } from '@data/api-integration'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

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

export function getApiIntegrationApi(filter, limit, offset) {
  return api
    .post(
      `/integration/search/byqual`,
      {
        qualDetails: filter.name ? buildQualifications(filter) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformApiIntegration),
        total: data.totalCount,
      }
    })
}

export function createApiIntegrationApi(data) {
  return api
    .post(`/integration`, transformApiIntegrationForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('api_integration'),
      }),
    })
    .then(transformApiIntegration)
}

export function updateApiIntegrationApi(data) {
  return api
    .patch(`/integration/${data.id}`, transformApiIntegrationForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('api_integration'),
      }),
    })
    .then(transformApiIntegration)
}

export function deleteApiIntegrationApi(id) {
  return api.delete(`/integration/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('api_integration'),
    }),
  })
}

export function generateApiKeyApi(id) {
  return api.get(`/generate/apikey/${id}`)
}
