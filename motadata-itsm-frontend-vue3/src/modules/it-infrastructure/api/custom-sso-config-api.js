import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformCustomSsoConfig,
  transformCustomSsoConfigForServer,
} from '@/data/custom-sso-config'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// product-type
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
  if ('ids' in qualificationFactors && qualificationFactors.ids.length) {
    quals.push(
      buildRelationalQualificationStructure('id', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function searchCustomSsoConfigApi(filter, limit, offset, additionalUrlParams = {}) {
  return api
    .post(
      `customsso/config/search/byqual`,
      {
        qualDetails: filter.name || filter.ids ? buildQualifications(filter) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionalUrlParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformCustomSsoConfig) : [],
        total: data.totalCount,
      }
    })
}

export function createCustomSsoConfigApi(data) {
  return api
    .post(`customsso/config`, transformCustomSsoConfigForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('login_provider'),
      }),
    })
    .then(transformCustomSsoConfig)
}

export function updateCustomSsoConfigApi(data) {
  return api
    .patch(`customsso/config/${data.id}`, transformCustomSsoConfigForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('login_provider'),
      }),
    })
    .then(transformCustomSsoConfig)
}

export function deleteCustomSsoConfigApi(id) {
  return api.delete(`customsso/config/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('login_provider'),
    }),
  })
}

export function getCustomSsoConfigMappingSupportedDataApi(loginProvider) {
  return api.get(`customsso/config/${loginProvider}/supporteddata`)
}
