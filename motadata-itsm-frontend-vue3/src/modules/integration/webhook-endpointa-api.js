import api from '@api'

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformWbehookEndpointForList,
  transformWebhookEndpointForServer,
} from '@data/webhook-endpoints'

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

export function searchWebhookEndpointApi(filter, limit, offset) {
  return api
    .post(
      `/webhook/config/search/byqual`,
      {
        qualDetails: filter.name ? buildQualifications(filter) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 10 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWbehookEndpointForList) || [],
        total: data.totalCount,
      }
    })
}

export function createWebhookEndpointApi(data) {
  return api
    .post(`/webhook/config`, transformWebhookEndpointForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('webhook_endpoint'),
      }),
    })
    .then((data) => transformWbehookEndpointForList(data))
}

export function updateWebhookEndpointApi(data) {
  return api
    .patch(`/webhook/config/${data.id}`, transformWebhookEndpointForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('webhook_endpoint'),
      }),
    })
    .then((data) => transformWbehookEndpointForList(data))
}

export function deleteWebhookEndpointApi(id) {
  return api
    .delete(`/webhook/config/${id}`, {
      message: __rootT('deleted_successfully', {
        resource: __rootTc('webhook_endpoint'),
      }),
    })
    .then((data) => data)
}

export function getWebhookAuthToken() {
  return api.get('/webhook/generate/apikey').then((data) => transformWbehookEndpointForList(data))
}
