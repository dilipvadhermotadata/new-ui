import api from '@/api'
import { getRootTranslator, getModuleTranslator } from '@/utils/get-module-translator'
import moduleConfig from './config'
import {
  transformSsoUserImportConfigurations,
  transformSsoUserImportConfigurationsForServer,
  transformSsoUserImportHistory,
} from '@/data/user-import-configurations'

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

export function searchSsoUserImportConfigurationsApi(filter, limit, offset) {
  return api
    .post(
      `/ssoimportuserconfig/search/byqual`,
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
        items: data.objectList
          ? (data.objectList || []).map(transformSsoUserImportConfigurations)
          : [],
        total: data.totalCount,
      }
    })
}

export function createSsoUserImportConfigurationsApi(data) {
  return api
    .post(`/ssoimportuserconfig`, transformSsoUserImportConfigurationsForServer(data), {
      message: __rootT('added_successfully', {
        resource: __t('user_import_config'),
      }),
    })
    .then(transformSsoUserImportConfigurations)
}

export function getSsoUserImportConfigurationsApi(data) {
  return api.get(`/ssoimportuserconfig/${data.id}`).then(transformSsoUserImportConfigurations)
}

export function updateSsoUserImportConfigurationsApi(data) {
  return api
    .patch(`/ssoimportuserconfig/${data.id}`, transformSsoUserImportConfigurationsForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __t('user_import_config'),
      }),
    })
    .then(transformSsoUserImportConfigurations)
}

export function getSsoUserImportSupportedMappingFieldsApi(
  ssoprovider,
  getOptions = false,
  additionalUrlParams = {}
) {
  return api.get(
    `/ssoimportuserconfig/${ssoprovider}${getOptions ? '/mapping' : ''}/supporteddata`,
    {
      params: {
        ...additionalUrlParams,
      },
    }
  )
}

export function deleteSsoUserImportConfigurationsApi(id) {
  return api.delete(`/ssoimportuserconfig/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __t('user_import_config'),
    }),
  })
}

export function getSsoUserImportHistoryApi(refId, limit, offset) {
  return api
    .post(
      `/ssoimport/${refId}/progress/search/byqual`,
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
        items: (data.objectList || []).map(transformSsoUserImportHistory),
        total: data.totalCount,
      }
    })
}

export function toggleSsoUserImportConfigurationsApi(id, disabled) {
  return api.patch(
    `/ssoimportuserconfig/${id}`,
    { disabled },
    {
      message: __rootT('updated_successfully', {
        resource: __t('user_import_config'),
      }),
    }
  )
}

export function getImportUserApi(ssoprovider, id) {
  return api.get(`/ssoimportuserconfig/${ssoprovider}/${id}/importuser`)
}

export function testSsoUserImportConfigurationApi(ssoprovider, config) {
  return api.post(
    `/ssoimportuserconfig/${ssoprovider}/testconnection`,
    {
      ...transformSsoUserImportConfigurationsForServer(config),
      id: config.id,
    },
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
