import api from '@api'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import moduleConfig from './config'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformExportGridDataForServer } from '@data/report'
import Constants from '@constants'

import {
  transformLdapConfigurations,
  transformLdapHistory,
  transformLdapConfigurationsForServer,
  transformLdapSchedule,
  transformLdapScheduleForServer,
  transformLdapFailedUsers,
} from '@data/ldap-configurations'

const __t = getModuleTranslator(moduleConfig.translationKey)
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
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}

const buildQualificationsSchedule = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.ldapIds) {
    quals.push(
      buildRelationalQualificationStructure(
        'objectId',
        'in',
        qualificationFactors.ldapIds,
        'long',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}
export function getLdapConfigurationsApi(filter, limit, offset) {
  return api
    .post(
      `/ldapconfiguration/search/byqual`,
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
        items: (data.objectList || []).map(transformLdapConfigurations),
        total: data.totalCount,
      }
    })
}

export function getLdapHistoryApi(refId, limit, offset) {
  return api
    .post(
      `/ldapconfiguration/progress/search/byqual`,
      {
        qualDetails: buildFlatQualificationStructure([
          buildRelationalQualificationStructure('refId', 'equal', refId, 'long', 'db'),
        ]),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          sort_by: 'createdTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformLdapHistory),
        total: data.totalCount,
      }
    })
}

export function createLdapConfigurationsApi(data) {
  return api
    .post(`/ldapconfiguration`, transformLdapConfigurationsForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('ldap_configurations'),
      }),
    })
    .then(transformLdapConfigurations)
}

export function getLdapSupportedMappingFieldsApi() {
  return api.get(`/ldapsupporteddata`)
}

export function updateLdapConfigurationsApi(data) {
  return api
    .patch(`/ldapconfiguration/${data.id}`, transformLdapConfigurationsForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('ldap_configurations'),
      }),
    })
    .then(transformLdapConfigurations)
}

export function deleteLdapConfigurationsApi(id) {
  return api.delete(`/ldapconfiguration/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('ldap_configurations'),
    }),
  })
}

export function getLdapImportUserApi(id) {
  return api.get(`/ldapconfiguration/${id}/import`)
}

export function testLdapConfigurationApi(config) {
  return api.post('/test/ldapconfiguration', transformLdapConfigurationsForServer(config), {
    notification: {
      message: __t('connection_success'),
      description: __t('connection_succeeded_with_ldap_server'),
      error: {
        message: __t('connection_failure'),
        description: __t('connection_failed'),
      },
    },
  })
}

export function getLdapScheduleSearchByQualApi(filter, limit, offset) {
  return api
    .post(
      `/ldapSchedule/search/byqual`,
      {
        qualDetails: filter.ldapIds ? buildQualificationsSchedule(filter) : undefined,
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
        items: (data.objectList || []).map(transformLdapSchedule),
        total: data.totalCount,
      }
    })
}

export function getLdapScheduleApi(id) {
  return api.get(`/ldapSchedule/${id}`).then(transformLdapSchedule)
}

export function createLdapScheduleApi(data) {
  return api
    .post(`/ldapSchedule`, transformLdapScheduleForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('ldap_schedule'),
      }),
    })
    .then(transformLdapSchedule)
}

export function updateLdapScheduleApi(data) {
  return api
    .patch(`/ldapSchedule/${data.parentId}`, transformLdapScheduleForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('ldap_schedule'),
      }),
    })
    .then(transformLdapSchedule)
}

export function toggleLdapScheduleApi(data) {
  return api
    .patch(
      `/ldapSchedule/${data.id}`,
      { disabled: data.disabled },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('ldap_schedule'),
        }),
      }
    )
    .then(transformLdapSchedule)
}

export function deleteLdapScheduleApi(id) {
  return api.delete(`/ldapSchedule/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('ldap_schedule'),
    }),
  })
}

// export function getImportUserProgressApi(refId, userType, limit, offset) {
//   return api
//     .post(
//       `/ldapconfiguration/${userType}/search/byqual/${refId}`,
//       {},
//       {
//         params: {
//           offset: offset || 0,
//           size: limit === undefined ? 1000 : limit,
//         },
//         notify: false,
//       }
//     )
//     .then((data) => {
//       return {
//         items: (data.objectList || []).map(transformLdapFailedUsers),
//         total: data.totalCount,
//       }
//     })
// }
export function getImportUserProgressApi(moduleName, refId, userType, limit, offset) {
  return api
    .post(
      `/${moduleName}/${refId}/${userType}/search/byqual`,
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
      return {
        items: (data.objectList || []).map(transformLdapFailedUsers),
        total: data.totalCount,
      }
    })
}

export function exportDataApi(data) {
  return api.post(
    '/analytics/export/griddata',
    transformExportGridDataForServer(data),
    {
      message: __rootT('export_successfully', {
        resource:
          data.model === Constants.USER_IMPORT_HISTORY_DETAILS
            ? __rootTc(data.exportDisplayName)
            : __rootTc(data.model),
      }),
    },
    {
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    }
  )
}
