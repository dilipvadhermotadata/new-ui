import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformApiCredential, transformApiCredentialForServer } from '@/data/api-credential'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// api credential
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
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}

export function getApiCredentialsApi(filter, limit, offset) {
  return api
    .post(
      `/apicredential/search/byqual`,
      {
        qualDetails: filter.name || filter.enabled ? buildQualifications(filter) : undefined,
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
        items: (data.objectList || []).map(transformApiCredential),
        total: data.totalCount,
      }
    })
}

export function createApiCredentialApi(data) {
  return api
    .post(`/apicredential`, transformApiCredentialForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('api_credential'),
      }),
    })
    .then(transformApiCredential)
}

export function updateApiCredentialApi(data) {
  return api
    .patch(`/apicredential/${data.id}`, transformApiCredentialForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('api_credential'),
      }),
    })
    .then(transformApiCredential)
}

export function deleteApiCredentialApi(id) {
  return api.delete(`/apicredential/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('api_credential'),
    }),
  })
}
