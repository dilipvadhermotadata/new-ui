import api from '@/api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  transformAvailableQualification,
} from '@/data/qualification'
import {
  transformDiscoveryAgents,
  transformAgentSetting,
  transformAgentSettingForServer,
  transformMobileAgentSetting,
  transformMobileAgentSettingForServer,
  transformDiscoveryPollerConfig,
  transformDiscoveryPollerConfigSetting,
  transformDiscoveryPollerConfigSettingForServer,
  transformAgentLogRequest,
  tranformCrendetialProfile,
  transformCreateCredentialProfileForServer,
  transformPollerBuild,
  transformAgentOverviewKpi,
  transformAgentActionsInstallations,
  transformAgentTaskHistory,
  transformEndpointSettings,
  transformEndpointSettingsForServer,
  transformEndpointAudit,
} from '@/data/discovery-agents'
import {
  // getModuleTranslator,
  getRootTranslator,
  getRootPluaralTranslator,
} from '@/utils/get-module-translator'
import { successToast } from '@ui'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const deletedQuery = (value) =>
  buildRelationalQualificationStructure('removed', 'equal', value, 'boolean', 'db')

export function getDiscoveryAgentsApi(
  searchCriteria,
  filters,
  limit,
  offset,
  additionalParams = {}
) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  // `filters.archived` asks for ONLY archived agents; additionalParams.excludeArchivedAgent
  // asks to omit them. Passing both contradicts and returns an empty list.
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  return api
    .post(
      `/endpoint/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          // spread first: explicit limit/offset args must win over caller-supplied params
          ...additionalParams,
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformDiscoveryAgents) || [],
        total: data.totalCount,
      }
    })
}

export function getEndpointsByQualApi(searchCriteria, filters, limit, offset, sortedColumn) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if (filters && 'archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  return api
    .post(
      `/agent/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformDiscoveryAgents) || [],
        total: data.totalCount,
      }
    })
}

export function getMobileAgentsApi(searchCriteria, limit, offset, sortedColumn) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  return api
    .post(
      `/agent/mobile/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformDiscoveryAgents) || [],
        total: data.totalCount,
      }
    })
}

export function deleteSingleCredentialProfileApi(id) {
  return api.delete(`/credentialprofile/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('credential_profile'),
    }),
  })
}

export function deleteDiscoveryAgentsApi(ids, isPermanentDelete, archiveEndPointScope) {
  return api
    .delete(`/agent/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        isPermanentDelete: isPermanentDelete,
        ...(archiveEndPointScope === undefined ? {} : { archiveEndPointScope }),
      },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        if (isPermanentDelete === true) {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
              {
                resource: __rootTc('discovery_agent', data.successIds.length),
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
                resource: __rootTc('discovery_agent', data.successIds.length),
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
                resource: __rootTc('discovery_agent', data.successIds.length),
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

export function getPollerUpgradeHistoryApi(filters, limit, offset) {
  const quals = []
  if ('name' in filters) {
    quals.push(
      buildRelationalQualificationStructure('pollerName', 'contains', filters.name, 'string', 'db')
    )
  }
  return api
    .post(
      '/pollerupgradehistory/search/byqual',
      {
        qualDetails: filters.name ? buildFlatQualificationStructure(quals) : undefined,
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
        items: data.objectList || [],
        total: data.totalCount,
      }
    })
}

export function restoreDiscoveryAgentsApi(ids) {
  return api
    .patch(`/agent/bulk/restore`, {
      objectIds: ids,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc('discovery_agent', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function getAgentByAssetApi(id) {
  return api
    .get(`/${id}/agent`, {
      notify: false,
    })
    .then((data) => {
      return transformDiscoveryAgents(data)
    })
}

export function upgradePollerApi(ids) {
  return api
    .patch(`/poller/bulk/upgrade`, {
      objectIds: ids,
    })
    .then((data) => {
      // Toasting on any 2xx (what the `message` option used to do) claimed
      // success even when the server rejected every id.
      if (data?.successIds?.length) {
        successToast(__rootT('upgrade_started_successfully'))
      }
      return {
        failed: Object.keys(data?.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function updatePollerBuild(data) {
  return api
    .patch(
      `/pollerbuild/${data.id}`,
      {
        pollerBuildAttachment: data.files && data.files.length ? data.files[0] : null,
      },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('poller_installation'),
        }),
      }
    )
    .then(transformPollerBuild)
}
export function getAgentSettingApi(id) {
  return api
    .get(`/agentpreference/setting`, {
      notify: false,
    })
    .then((data) => {
      return transformAgentSetting(data)
    })
}

export function getEndpointSettingsApi() {
  return api
    .get(`/endpoint-settings`, {
      notify: false,
    })
    .then(transformEndpointSettings)
}

export function updateEndpointSettingsApi(data) {
  return api
    .patch(`/endpoint-settings`, transformEndpointSettingsForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('endpoint_scope_policy'),
      }),
    })
    .then(transformEndpointSettings)
}

// Endpoint-scope qualification supported data (for endpoint-scope policy)
export function getEndpointScopeQualificationSupportedDataApi() {
  return api
    .get(`/endpoint_view/workflow/qualification/supportedData`, {
      notify: false,
    })
    .then(({ qualifications }) => (qualifications || []).map(transformAvailableQualification))
}

export function getEndpointAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/configurationactivity`, filterFactor, {
      params: {
        size: pageSize || 1000,
        offset: offset || 0,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformEndpointAudit),
        total: data.totalCount,
      }
    })
}

// Bulk delete end point scope
export function bulkDeleteEndpointScopeApi(ids) {
  return api.delete(`/endpointscope/bulk/delete`, {
    data: { objectIds: ids },
    message: __rootT('removed_successfully', {
      resource: `${ids.length > 1 ? __rootTc('computer', 2) : __rootTc('computer')}`,
    }),
  })
}

export function deleteAgentApi() {
  return api.delete(`/agentbuildautomation/agentbuild/remove`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('agent'),
    }),
  })
}

export function updateAgentSetting(data, resourceKey = 'agent_setting') {
  return api
    .patch(`/agentpreference/setting`, transformAgentSettingForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc(resourceKey),
      }),
    })
    .then(transformAgentSetting)
}

export function updateAgentServerCommnucationPrerernce(data) {
  return api.patch(
    `/agentpreference/setting`,
    {
      optForMoreSecureCommunication: data,
    },
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('agent_setting'),
      }),
    }
  )
}

export function getMobileAgentSettingsApi(id) {
  return api
    .get(`/mobilediscoveryconfig`, {
      notify: false,
    })
    .then((data) => {
      return transformMobileAgentSetting(data)
    })
}

export function updateMobileAgentSettings(data) {
  return api
    .patch(`/mobilediscoveryconfig`, transformMobileAgentSettingForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('mobile_agent_setting'),
      }),
    })
    .then(transformMobileAgentSetting)
}

export function getMobileAgentSettingsQrCodeApi() {
  return api.get(`/mobilediscoveryconfig/qrcode`)
}

export function getCredentialProfileApi(
  filters,
  credentialType,
  limit,
  offset,
  additionalParams = {}
) {
  let qualDetails = []

  qualDetails.push(
    buildRelationalQualificationStructure('credentialType', 'in', credentialType, 'enum', 'db')
  )
  if ('name' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('name', 'contains', filters.name, 'string', 'db')
    )
  }

  if (filters.filterType && filters.filterType === 'archived') {
    qualDetails.push(deletedQuery(true))
  }

  if (filters.filterType && filters.filterType !== 'archived') {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'disabled',
        'equal',
        filters.filterType !== 'enabled',
        'boolean',
        'db'
      )
    )
  }

  if ('ids' in filters) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }

  return api
    .post(
      `/credentialprofile/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionalParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(tranformCrendetialProfile) || [],
        total: data.totalCount,
      }
    })
}

export function createCredentialProfileApi(data, credentialType) {
  return api.post(
    `/credentialprofile`,
    {
      ...transformCreateCredentialProfileForServer(data),
      credentialType,
    },
    {
      message: __rootT('created_successfully', {
        resource: `${__rootTc('credential_profile')}`,
      }),
    }
  )
}

export function toggleEnableCredentialProfileApi(id, data) {
  return api
    .patch(`credentialprofile/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('credential_profile')}`,
      }),
    })
    .then((data) => tranformCrendetialProfile(data))
}

export function updateCredentialProfileApi(data) {
  return api
    .patch(`/credentialprofile/${data.id}`, transformCreateCredentialProfileForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('credential_profile')}`,
      }),
    })
    .then((data) => tranformCrendetialProfile(data))
}

export function getPollerBuildApi(filter, limit, offset) {
  return api
    .post(
      `/pollerbuild/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformPollerBuild),
        total: data.totalCount,
      }
    })
}

export function getDiscoverPollerConfigApi(filters, searchCriteria, limit, offset, sortedColumn) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if (filters.name) {
    qualDetails.push(
      buildRelationalQualificationStructure('name', 'contains', filters.name, 'string', 'db')
    )
  }
  if (filters.nmapEnabled) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'nmapEnabled',
        'equal',
        filters.nmapEnabled,
        'boolean',
        'db'
      )
    )
  }
  if (filters.selectedItemNames && filters.selectedItemNames.length) {
    qualDetails.push(
      buildRelationalQualificationStructure('name', 'in', filters.selectedItemNames, 'string', 'db')
    )
  }
  if (filters.ids) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  return api
    .post(
      `/poller/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformDiscoveryPollerConfig) || [],
        total: data.totalCount,
      }
    })
}

export function getDiscoveryPollerConfigSettingsApi() {
  return api
    .get(`/poller/config`, {
      notify: false,
    })
    .then((data) => {
      return transformDiscoveryPollerConfigSetting(data)
    })
}

export function updateDiscoveryPollerConfigSettingsApi(data) {
  return api
    .patch(`/poller/config`, transformDiscoveryPollerConfigSettingForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('discovery_poller'),
      }),
    })
    .then(transformDiscoveryPollerConfigSetting)
}

export function deleteDiscoveryPollerConfigApi(ids) {
  return api.delete(`/poller/bulk/delete`, {
    data: { objectIds: ids },
    message: __rootT('deleted_successfully', {
      resource: __rootTc('discovery_poller'),
    }),
  })
}

export function deleteCredentialProfileApi(ids, isPermanentDelete) {
  return api
    .delete(`/credentialprofile/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        isPermanentDelete: isPermanentDelete,
      },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'archived_successfully_multiple' : 'archived_successfully',
            {
              resource: __rootTc('credential_profile', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function restoreCredentialProfileApi(ids) {
  return api
    .patch(`/credentialprofile/bulk/restore`, {
      objectIds: ids,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc('credential_profile', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function requestLogApi(id, type) {
  if (type === 'agent') {
    return api.get(`/agent/log-download-request/${id}`, {
      message: __rootT('sent_successfully', {
        resource: __rootTc('request_agent_log'),
      }),
    })
  } else if (type === 'rdp_agent') {
    return api.patch(
      `/rdpagent/${id}`,
      {
        sendLogDownloadRequest: true,
      },
      {
        message: __rootT('sent_successfully', {
          resource: __rootTc('request_rdp_log'),
        }),
      }
    )
  } else if (type === 'integration_connector') {
    return api.get(`/integration_connector/log-download-request/${id}`, {
      message: __rootT('sent_successfully', {
        resource: __rootTc('request_integration_connector_log'),
      }),
    })
  } else if (type === 'poller') {
    return api.get(`/poller/log-download-request/${id}`, {
      message: __rootT('sent_successfully', {
        resource: __rootTc('request_poller_log'),
      }),
    })
  } else {
    return undefined
  }
}
export function getAgentsLogApi(type, id, limit, offset) {
  return api
    .post(
      `/${type}/${id}/loghistory/search/byqual`,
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
        items: (data.objectList || []).map(transformAgentLogRequest) || [],
        total: data.totalCount,
      }
    })
}

// KPI overview for Agents
export function getAgentOverviewKpiApi() {
  return api.get(`/analytics/agent/overview/kpi`).then(transformAgentOverviewKpi)
}

export function searchAgentActionsInstallationsApi(agentActionId, qualifications, limit, offset) {
  const qualDetails = [...((qualifications || {}).quals || [])]

  return api
    .post(
      `/remotedeployment/${agentActionId}/installations`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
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
          ? (data.objectList || []).map(transformAgentActionsInstallations)
          : [],
        total: data.totalCount,
      }
    })
}

export function agentTaskHistoryApi(agentId, qualifications, limit, offset) {
  return api
    .post(
      `/agent/${agentId}/history`,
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
        items: data.objectList ? (data.objectList || []).map(transformAgentTaskHistory) : [],
        total: data.totalCount,
      }
    })
}

export function getUpgradeAgentApi(qualifications, limit, offset, additionalParams = {}) {
  const qualDetails = [...((qualifications || {}).quals || [])]
  return api
    .post(
      `/endpoint/eligibleforupgrade`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          // spread first: explicit limit/offset args must win over caller-supplied params
          ...additionalParams,
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformDiscoveryAgents) || [],
        total: data.totalCount,
      }
    })
}

export function exportAgentActionHistoryApi(moduleName, data) {
  return api
    .post(`/analytics/download/${moduleName}/list`, data)
    .then((data) => {
      successToast(__rootTc('file_generation_iniated'))
    })
    .catch((error) => {
      if ((error.response || {}).status === 429) {
        successToast(__rootTc('too_many_download_process_requests'))
      }
    })
}
