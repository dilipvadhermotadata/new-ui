import api from '@api'
import { successToast } from '@ui'
import {
  transformComputerForList,
  transformComputerForServer,
  transformComputerForDetail,
} from '@data/computer'
import { transformPatchCommandForList } from '@data/patch'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { getEncryptedPassword } from '@/utils/password'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const getQualifications = (filters) => {
  const qualDetails = []
  if ('ids' in filters) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  if ('excludedIds' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('id', 'not_in', filters.excludedIds, 'long', 'db')
    )
  }
  if ('os_platform' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'os_platform',
        'in',
        filters.os_platform,
        'enum',
        'variable'
      )
    )
  }
  if ('platform' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('platform', 'in', [filters.platform], 'listEnum', 'db')
    )
  }
  if ('platform_in' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('platform', 'in', filters.platform_in, 'listEnum', 'db')
    )
  }
  if ('autoDeploymentPlatform' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'platform',
        'in',
        [filters.autoDeploymentPlatform],
        'listEnum',
        'db'
      )
    )
  }
  if ('remoteOfficeId' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'remoteOfficeId',
        'equal',
        filters.remoteOfficeId,
        'long',
        'db'
      )
    )
  }
  return qualDetails
}

export function searchComputerApi(
  filters,
  searchCriterias,
  limit,
  offset,
  sortedColumn,
  additionalParams = {}
) {
  // Normal page search passes a FlatQualificationRest ({ quals: [...] }).
  // A KPI/widget drill-down passes a single qualification object (e.g.
  // BinaryQualificationRest) that has NO top-level `quals` — previously that
  // was dropped, so the drill-down filter never reached the endpoint search.
  const searchCriteriasQuals = Array.isArray((searchCriterias || {}).quals)
    ? searchCriterias.quals
    : searchCriterias && searchCriterias.type
      ? [searchCriterias]
      : []
  const qualDetails = [...searchCriteriasQuals, ...getQualifications(filters)]

  const quals = []

  quals.push(
    buildRelationalQualificationStructure('endPointEnabled', 'equal', true, 'boolean', 'db')
  )

  if (qualDetails.length) {
    quals.push(...qualDetails)
  }

  return api
    .post(
      `/endpoint/search/byqual`,
      {
        qualDetails: buildFlatQualificationStructure(quals),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...additionalParams,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}

export function getApi(id) {
  return api.get(`/computer/${id}`).then(transformComputerForDetail)
}

export function updateApi({ id, ...change }, type, action) {
  return api
    .patch(`/computer/${id}`, transformComputerForServer(change), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('endpoint', 1),
      }),
    })
    .then(transformComputerForDetail)
}

export function searchComputerBasedOnPatchApi(
  patchId,
  patchType,
  filters,
  searchCriterias,
  limit,
  offset,
  sortedColumn
) {
  const qualDetails = [...((searchCriterias || {}).quals || []), ...getQualifications(filters)]
  return api
    .post(
      `/computer/${patchId}/${patchType}/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}

export function searchComputerCommnadApi(refId, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/computer/${refId}/installations`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformPatchCommandForList) : [],
        total: data.totalCount,
      }
    })
}

export function searchComputerForDeployRequestApi(
  filters,
  searchCriterias,
  limit,
  offset,
  installationtype,
  additionalSearchData = {}
) {
  const qualDetails = [...((searchCriterias || {}).quals || []), ...getQualifications(filters)]
  return api
    .post(
      `/computer/${installationtype}/search/byqual`,
      {
        qual: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
        ...additionalSearchData,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}

export function computerTargetPreviewApi(
  searchCriterias,
  limit,
  offset,
  additionalSearchData = {}
) {
  const qualDetails = [...((searchCriterias || {}).quals || [])]
  return api
    .post(
      `/computer/target/agent`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
        ...additionalSearchData,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}

export function scanNowApi(computerId) {
  // Caller (detail.vue's unified Scan Now handler) is responsible for
  // surfacing the toast — swallowing here would prevent the unified
  // button from knowing the scan failed (REQ-SCN-001_001).
  return api.post(
    `/computer/scanpatch/${computerId}`,
    {},
    {
      notify: false,
      message: __rootT('scan_submitted_successfully'),
    }
  )
}

// TFS-40006 — Unified scan trigger. Backend inspects active license and
// dispatches patch and/or vuln scans; UI is license-agnostic. The api
// wrapper surfaces the backend's `userMessage` on error automatically,
// so the caller does not need to handle error toasts itself.
export function scanNowUnifiedApi(endpointId) {
  return api.post(
    `/computer/scan/${endpointId}`,
    {},
    {
      message: __rootT('scan_submitted_successfully'),
    }
  )
}

/**
 * Strip stack-trace markers, file paths, and exception class names from a
 * raw backend error before showing it to the end user in the scan-status
 * tooltip. REQ-SCN-001_002 security constraint: "no internal stack traces,
 * file system paths, or sensitive system identifiers must be exposed".
 *
 * @param {string} raw — backend error string (may be sanitized already,
 *   but we defend in depth)
 * @returns {string} concise, user-safe message; falls back to a generic
 *   string if nothing safe remains.
 */
export function sanitizeScanErrorMessage(raw) {
  if (!raw || typeof raw !== 'string') {
    return __rootT('scan_failed_generic')
  }
  let msg = raw
    // strip stack frames like "\n\tat com.foo.Bar.method(File.java:42)"
    .replace(/\n?\s*at\s+[\w$.<>]+\([^)]*\)/g, '')
    // strip absolute unix paths
    .replace(/(?:\/[\w.\-]+)+/g, '')
    // strip windows paths
    .replace(/[A-Za-z]:\\(?:[\w.\-]+\\?)+/g, '')
    // strip fully-qualified exception class names
    .replace(/(?:[a-z][\w]*\.)+[A-Z][\w]*(?:Exception|Error)/g, '')
    .trim()
  if (!msg) {
    return __rootT('scan_failed_generic')
  }
  // cap length to keep the tooltip readable
  return msg.length > 200 ? `${msg.slice(0, 197)}...` : msg
}

export function getScanPatchStatusApi(id) {
  return api.get(`/computer/scanpatchstatus/${id}`)
}

export function searchComputerForComputerGroupApi(
  filters,
  searchCriterias,
  limit,
  offset,
  sortedColumn,
  additionalParams = {}
) {
  const qualDetails = [...((searchCriterias || {}).quals || []), ...getQualifications(filters)]
  return api
    .post(
      `/computergroup/computer/search/byqual`,
      {
        qualDetails: qualDetails.length
          ? buildFlatQualificationStructure(qualDetails)
          : searchCriterias !== null
            ? searchCriterias
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...additionalParams,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}
export function searchComputerForPackageDeployRequestApi(
  filters,
  searchCriterias,
  limit,
  offset,
  additionalSearchData = {}
) {
  const qualDetails = [...((searchCriterias || {}).quals || []), ...getQualifications(filters)]
  return api
    .post(
      `/computer/package/search/byqual`,
      {
        qual: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
        ...additionalSearchData,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}

export function getComputerSystemRebootActionApi(systemaction, id) {
  return api.post(
    `/computer/${systemaction}/${id}`,
    {},
    {
      notify: false,
      message: __rootT('system_action_submitted_successfully'),
    }
  )
}

export function scanVulnerabilityApi(endpointId) {
  return api.post(
    `/computer/scanvuln/${endpointId}`,
    {},
    {
      message: __rootT('scan_submitted_successfully'),
    }
  )
}

export function removeEndpointApi(ids) {
  return api.delete(`/vuln/endpointscope/bulk/delete`, {
    data: { objectIds: ids },
    message: __rootT('removed_successfully', {
      resource: ids.length > 1 ? __rootTc('endpoint_scope', 2) : __rootTc('endpoint_scope'),
    }),
  })
}

export function bulkScanEndpointsApi(ids) {
  return api.post(`/computer/bulk/scan`, { objectIds: ids }, { notify: false }).then((data) => {
    if (data && data.successIds && data.successIds.length > 0) {
      successToast(__rootT('scan_submitted_successfully'))
    }
    return {
      failed: Object.keys((data && data.failerIds) || {}).map((key) => ({
        id: parseInt(key, 10),
        message: data.failerIds[key].userMessage,
      })),
    }
  })
}

export function bulkRebootEndpointsApi(ids) {
  return api.post(`/computer/bulk/reboot`, { objectIds: ids }, { notify: false }).then((data) => {
    if (data && data.successIds && data.successIds.length > 0) {
      successToast(__rootT('system_action_submitted_successfully'))
    }
    return {
      failed: Object.keys((data && data.failerIds) || {}).map((key) => ({
        id: parseInt(key, 10),
        message: data.failerIds[key].userMessage,
      })),
    }
  })
}

// Additively appends the given tags to every selected endpoint. The backend
// union-merges per endpoint (skipping tags already present) and records each
// real change in the endpoint's Audit Trail — the client sends only the newly
// entered tags, never the merged set, to avoid a lost-update race.
export function bulkAddTagsEndpointsApi(ids, tags) {
  return api
    .post(
      `/endpointscope/bulk/update`,
      { objectIds: ids, updateMap: { tags, appendTags: true } },
      { notify: false }
    )
    .then((data) => {
      const successCount = (data && data.successIds && data.successIds.length) || 0
      if (successCount > 0) {
        successToast(__rootT('tags_added_to_endpoints', { count: successCount }))
      }
      return {
        successCount,
        failed: Object.keys((data && data.failerIds) || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

// Saves the macOS Administrator credential used by OS Patch Deployment to sign in
// unattended. Routed through the bulk endpoint even for a single endpoint —
// PATCH /computer/{id} (updateApi below) has no adminUserName/adminPassword fields
// on its request DTO, but POST /endpointscope/bulk/update already supports them.
export function updateAdminCredentialApi(ids, { adminUserName, adminPassword }) {
  const updateMap = { adminUserName }
  // Omitted entirely (not just blank) means "keep the existing password unchanged" —
  // see configure-credential.vue's handleSubmit, which only includes adminPassword
  // once the user has actually focused/typed over the mask (CRED_001 §9-10).
  if (adminPassword !== undefined) {
    updateMap.adminPassword = getEncryptedPassword(adminPassword)
  }
  return api
    .post(
      `/endpointscope/bulk/update`,
      {
        objectIds: ids,
        updateMap,
      },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('endpoint', ids.length > 1 ? 2 : 1),
        }),
      }
    )
    .then((data) => ({
      successCount: (data && data.successIds && data.successIds.length) || 0,
      failed: Object.keys((data && data.failerIds) || {}).map((key) => ({
        id: parseInt(key, 10),
        message: data.failerIds[key].userMessage,
      })),
    }))
}

/** Patch installation counts by execution status, created in the last 3 months. */
export function getEndpointDeploymentCountApi(endpointId) {
  return api.get(`analytics/remotedeployment-analytics/endpoint/${endpointId}`, { notify: false })
}

export function getEndpointVulnerabilityCountApi(endpointId) {
  return api.get(`analytics/remotedeployment-analytics/endpoint/${endpointId}/vulnerability`, {
    notify: false,
  })
}
