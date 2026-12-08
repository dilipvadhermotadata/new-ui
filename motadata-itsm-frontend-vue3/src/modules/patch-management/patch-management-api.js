import api from '@api'

import {
  // getModuleTranslator,
  getRootTranslator,
  getRootPluaralTranslator,
} from '@/utils/get-module-translator'
// import moduleConfig from './config'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  buildNameFilterQuery,
} from '@/data/qualification'
import {
  transformProxyConfig,
  transformProxyConfigForServer,
  transformPatch,
  transformPatchForServer,
  transformSystemHealthSettings,
  transformStorageConfig,
  transformStorageConfigForServer,
  transformComputerGroup,
  transformComputerGroupForServer,
  transformLanguage,
  transformAllLanguage,
  transformDeploymentNotification,
  transformDeploymentNotificationForServer,
  transformBandwidthUtilization,
  transformBandwidthUtilizationForServer,
  transformRelayServerConfiguration,
  transformRelayServerConfigurationForServer,
  transformPatchAudit,
  transformFileServer,
  transformFileServerForServer,
  transformFileServerBuild,
  transformFileServerBuildHistory,
  transformThirdPartyApplication,
  transformThirdPartyApplicationSettings,
  transformThirdPartyApplicationSettingsForServer,
} from '@/data/patch-management'
import {
  transformPatchApprovalPolicy,
  transformPatchApprovalPolicyForServer,
} from '@/data/approval-policy'
import { successToast } from '@ui'
import { useComputerGroupMethods } from '@/state/computer-group/helpers'
// const __t = getModuleTranslator(moduleConfig.translationKey)
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createProxyServerConfigApi(data) {
  return api
    .post('/proxyserver', transformProxyConfigForServer(data), {
      message: __rootT('added_successfully', {
        resource: `${__rootTc('proxy_server_configuration')}`,
      }),
    })
    .then(transformProxyConfig)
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
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  if (qualificationFactors.types) {
    quals.push(
      buildRelationalQualificationStructure(
        'proxyType',
        'in',
        qualificationFactors.types,
        'enum',
        'db'
      )
    )
  }

  return buildFlatQualificationStructure(quals)
}
export function getProxyServerConfigApi(filter, limit, offset) {
  return api
    .post(
      '/proxyserver/search/byqual',
      {
        qualDetails:
          filter.name || filter.enabled || filter.types ? buildQualifications(filter) : undefined,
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
        items: (data.objectList || []).map(transformProxyConfig),
        total: data.totalCount,
      }
    })
}
const buildQualificationsForComputerGroup = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(buildNameFilterQuery(qualificationFactors.name))
  }
  if (qualificationFactors.selectedName && qualificationFactors.selectedName.length) {
    quals.push(buildNameFilterQuery(qualificationFactors.selectedName, 'in'))
  }
  if (qualificationFactors.ids) {
    quals.push(
      buildRelationalQualificationStructure('id', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  return buildFlatQualificationStructure(quals)
}

const buildQualificationsForLanguage = (qualifications) => {
  const quals = []
  if (qualifications.ids) {
    quals.push(buildRelationalQualificationStructure('id', 'in', qualifications.ids, 'long', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}

export function saveProxyServerConfigApi(config) {
  return api
    .patch(`/proxyserver/${config.id}`, transformProxyConfigForServer(config), {
      message: __rootT('saved_successfully', {
        resource: `${__rootTc('proxy_server_configuration')}`,
      }),
    })
    .then(transformProxyConfig)
}
export function deleteProxyServerApi(id) {
  return api.delete(`/proxyserver/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: `${__rootTc('proxy_server_configuration')}`,
    }),
  })
}
export function testProxyServerConfigApi(config) {
  const payload = {
    ...transformProxyConfig(config),
    ...(config.testUrl ? { testUrl: config.testUrl } : {}),
  }
  return api.post('/proxyserver/testconnection', payload, {
    notify: false,
  })
}

export function getPatchApprovalPolicyApi() {
  return api.get('/patchapprovalsetting').then(transformPatchApprovalPolicy)
}

export function updatePatchApprovalPolicyApi(data) {
  return api
    .patch(`/patchapprovalsetting`, transformPatchApprovalPolicyForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('patch_approval_policy'),
      }),
    })
    .then(transformPatchApprovalPolicy)
}

export function getBandwidthUtilizationApi() {
  return api.get('/bandwidthlimit/setting').then(transformBandwidthUtilization)
}

export function updateBandwidthUtilizationApi(data) {
  return api.patch('/bandwidthlimit/setting', transformBandwidthUtilizationForServer(data), {
    message: __rootT('updated_successfully', {
      resource: __rootTc('bandwidth_utilization'),
    }),
  })
}

// Relay Server Configuration
export function getRelayServerConfigurationApi() {
  return api.get('/relayserverconfiguration').then(transformRelayServerConfiguration)
}

export function updateRelayServerConfigurationApi(data) {
  return api.patch('/relayserverconfiguration', transformRelayServerConfigurationForServer(data), {
    message: __rootT('updated_successfully', {
      resource: __rootTc('relay_server_settings'),
    }),
  })
}
export function getAgentsApi() {
  return api.get('/endpointscope')
}

// Add end point scope
export function updateComputerApi(data) {
  return api
    .post('/endpointscope/bulk/update', {
      objectIds: data.endpointIds,
      updateMap: {
        endPointEnabled: true,
      },
    })
    .then((response) => {
      if (response.successIds) {
        successToast(
          __rootT('added_successfully', {
            resource: `${
              data.endpointIds && data.endpointIds.length > 1
                ? __rootTc('endpoint', 2)
                : __rootTc('endpoint')
            }`,
          })
        )
      }
      return {
        failed: Object.keys(response.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: response.failerIds[key].userMessage,
        })),
      }
    })
}

// Delete end point scope
export function deleteComputerApi(ids) {
  return api.post(
    `/endpointscope/bulk/update`,
    {
      objectIds: ids,
      updateMap: {
        endPointEnabled: false,
      },
    },
    {
      message: __rootT('removed_successfully', {
        resource: `${ids.length > 1 ? __rootTc('endpoint', 2) : __rootTc('endpoint')}`,
      }),
    }
  )
}

export function getPatchDetailsApi() {
  return api.get(`/patchdbsettings`).then(transformPatch)
}

export function getThirdPartyApplicationsApi(qualifications, limit, offset) {
  return api
    .post(
      '/thirdparty-application/search/byqual',
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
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
        items: (data.objectList || []).map(transformThirdPartyApplication),
        total: data.totalCount,
      }
    })
}

export function updatePatchApi(data) {
  return api
    .patch(`/patchdbsettings`, transformPatchForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('patch_details')}`,
      }),
    })
    .then(transformPatch)
}

export function updatePatchManuallApi() {
  return api.get('/patchdbsettings/manualupdate')
}

export function getProcessStatusApi() {
  return api.get('/patchdbsettings/isrunning')
}

export function getSystemHealthSettingsApi() {
  return api.get('/systemHealthPolicy').then(transformSystemHealthSettings)
}

export function updateSystemHealthSettingsApi(data) {
  return api
    .patch('/systemHealthPolicy', transformSystemHealthSettings(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('system_health_settings'),
      }),
    })
    .then(transformSystemHealthSettings)
}

export function getStorageConfigApi() {
  return api.get('/storageconfiguration').then(transformStorageConfig)
}
export function updateStorageConfigApi(data) {
  return api
    .patch(`storageconfiguration`, transformStorageConfigForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('patch_storage_config'),
      }),
    })
    .then(transformStorageConfig)
}

export function getComputerGroupsApi(filter, limit, offset, additionaParams = {}) {
  return api
    .post(
      '/computergroup/search/byqual',
      {
        qualDetails:
          filter.name || filter.selectedName || filter.ids
            ? buildQualificationsForComputerGroup(filter)
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
          ...additionaParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformComputerGroup),
        total: data.totalCount,
      }
    })
}

export function updateComputerGroupsApi(data) {
  return api
    .patch(`/computergroup/${data.id}`, transformComputerGroupForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('endpoint_group'),
      }),
    })
    .then((response) => {
      useComputerGroupMethods().invalidateComputerGroups()
      return transformComputerGroup(response)
    })
}

export function deleteComputerGroupApi(id) {
  return api
    .delete(`/computergroup/${id}`, {
      message: __rootT('removed_successfully', {
        resource: `${__rootTc('endpoint_group')}`,
      }),
    })
    .then((response) => {
      useComputerGroupMethods().invalidateComputerGroups()
      return response
    })
}

export function createComputerGroupApi(data) {
  return api
    .post('/computergroup', transformComputerGroupForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc(`${__rootTc('endpoint_group')}`),
      }),
    })
    .then((response) => {
      useComputerGroupMethods().invalidateComputerGroups()
      return transformComputerGroup(response)
    })
}

export function getComputerGroupDetailApi(id) {
  return api.get(`/computergroup/${id}`).then(transformComputerGroup)
}

export function getLanguagesApi(filters) {
  return api
    .post(
      '/patchlanguage/search/byqual',
      filters.ids ? { qualDetails: buildQualificationsForLanguage(filters) } : {},
      {
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformLanguage),
        total: data.totalCount,
      }
    })
}

export function getAllLanguagesApi() {
  return api.get('/patchlanguage/allname').then(transformAllLanguage)
}
export function getDeploymentNotificationApi() {
  return api.get('/deploymentnotification').then(transformDeploymentNotification)
}

export function updateDeploymentNotificationApi(data) {
  return api
    .patch(`/deploymentnotification`, transformDeploymentNotificationForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('deployment_notification')}`,
      }),
    })
    .then(transformDeploymentNotification)
}

// TFS-47564 - in-use behaviour for every third-party application (singleton settings resource).
export function getThirdPartyApplicationSettingsApi() {
  return api.get('/thirdpartyapplicationsettings').then(transformThirdPartyApplicationSettings)
}

export function updateThirdPartyApplicationSettingsApi(data) {
  return api
    .patch(
      `/thirdpartyapplicationsettings`,
      transformThirdPartyApplicationSettingsForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: `${__rootTc('installation_behaviour')}`,
        }),
      }
    )
    .then(transformThirdPartyApplicationSettings)
}

export function getPatchAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/configurationactivity`, filterFactor, {
      params: {
        size: pageSize || 1000,
        offset: offset || 0,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformPatchAudit),
        total: data.totalCount,
      }
    })
}
const deletedQuery = (value) =>
  buildRelationalQualificationStructure('removed', 'equal', value, 'boolean', 'db')

export function getFileServerApi(searchCriteria, filters, limit, offset) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  return api
    .post(
      '/fileserver/search/byqual',
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformFileServer) || [],
        total: data.totalCount,
      }
    })
}

export function updateFileServerApi(data) {
  return api
    .patch(`/fileserver/${data.id}`, transformFileServerForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('server_list'),
      }),
    })
    .then(transformFileServer)
}

export function deleteFileServerApi(ids, isPermanentDelete) {
  return api
    .delete(`/fileserver/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        isPermanentDelete: isPermanentDelete,
      },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        if (isPermanentDelete === true) {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
              {
                resource: __rootTc('server_list', data.successIds.length),
              }
            )}`
          )
        } else if (isPermanentDelete === false) {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1
                ? 'archived_successfully_multiple'
                : 'archived_successfully',
              {
                resource: __rootTc('server_list', data.successIds.length),
              }
            )}`
          )
        } else {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1
                ? 'archived_successfully_multiple'
                : 'archived_successfully',
              {
                resource: __rootTc('server_list', data.successIds.length),
              }
            )}`
          )
        }
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function upgradeFileServerApi(ids) {
  return api.patch(
    `/fileserver/bulk/upgrade`,
    {
      objectIds: ids,
    },
    {
      message: __rootT('file_server_upgrade_started_successfully'),
    }
  )
}

export function testFileServerApi(data) {
  return api.get(`/fileserver/testconnection/${data.id}`)
}

export function getFileServerListApi() {
  return api.get('/fileserver/list').then((data) => {
    return {
      items: data.objectList || [],
      total: data.totalCount,
    }
  })
}

export function getFileServerBuildApi(filter, limit, offset) {
  return api
    .post(
      '/fileServerBuild/search/byqual',
      {},
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformFileServerBuild) || [],
        total: data.totalCount,
      }
    })
}

export function updateFileServerBuildApi(data) {
  return api
    .patch(
      `/fileServerBuild/${data.id}`,
      {
        fileServerBuildAttachment: data.files && data.files.length ? data.files[0] : null,
      },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('file_server_build'),
        }),
      }
    )
    .then(transformFileServerBuild)
}

export function getFileServerBuildHistoryApi(searchCriteria, limit, offset) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  return api
    .post(
      '/fileserver/upgrade/history/search/byqual',
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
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
        items: (data.objectList || []).map(transformFileServerBuildHistory) || [],
        total: data.totalCount,
      }
    })
}
