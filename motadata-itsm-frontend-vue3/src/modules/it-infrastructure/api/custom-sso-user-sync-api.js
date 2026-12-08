import api from '@/api'
import { getRootTranslator, getModuleTranslator } from '@/utils/get-module-translator'
import moduleConfig from './config'
import {
  transformCustomSsoUserSync,
  transformCustomSsoUserSyncForServer,
  transformCusotmSsoUserSyncHistory,
} from '@/data/custom-sso-user-sync'

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __t = getModuleTranslator(moduleConfig.translationKey)
const __rootT = getRootTranslator()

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

export function searchCustomSsoUserSyncApi(filter, limit, offset) {
  return api
    .post(
      `/customsso/usersync/search/byqual`,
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
        items: data.objectList ? (data.objectList || []).map(transformCustomSsoUserSync) : [],
        total: data.totalCount,
      }
    })
}

export function createCustomSsoUserSyncApi(data) {
  return api
    .post(`/customsso/usersync`, transformCustomSsoUserSyncForServer(data), {
      message: __rootT('added_successfully', {
        resource: __t('user_import_config'),
      }),
    })
    .then(transformCustomSsoUserSync)
}

export function getCustomSsoUserSyncApi(data) {
  return api.get(`/customsso/usersync/${data.id}`).then(transformCustomSsoUserSync)
}

export function updateCustomSsoUserSyncApi(data) {
  return api
    .patch(`/customsso/usersync/${data.id}`, transformCustomSsoUserSyncForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __t('user_import_config'),
      }),
    })
    .then(transformCustomSsoUserSync)
}

export function getCusotmSsoUserSyncSupportedMappingFieldsApi(ssoprovider) {
  return api.get(`/customsso/usersync/${ssoprovider}/supporteddata`)
}

export function deleteCustomSsoUserSyncApi(id) {
  return api.delete(`/customsso/usersync/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __t('user_import_config'),
    }),
  })
}

export function getCusotmSsoUserSyncHistoryApi(refId, limit, offset) {
  return api
    .post(
      `/userimport/${refId}/progress/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          sort_by: 'executionTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformCusotmSsoUserSyncHistory),
        total: data.totalCount,
      }
    })
}

export function getCustomSsoSyncUserApi(id) {
  return api.get(`/customsso/usersync/${id}/importuser`)
}

export function testCustomSsoUserSyncApi(ssoprovider, config) {
  return api.post(
    `/customsso/usersync/${ssoprovider}/testconnection`,
    transformCustomSsoUserSyncForServer(config),
    {
      notification: {
        message: __t('connection_success'),
        description: __t('connection_succeeded_with_sso_provider'),
        error: {
          message: __t('connection_failure'),
          description: __t('connection_failed'),
        },
      },
    }
  )
}
