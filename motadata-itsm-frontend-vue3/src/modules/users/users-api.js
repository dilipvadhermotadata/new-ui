import api from '@api'
import { successToast, errorToast } from '@ui'
import { useNotifications } from '@/composables/useNotifications'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import {
  transformBatchQualForServer,
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import {
  transformUserForList,
  transformUser,
  transformUserForServer,
  transformSuperAdminForServer,
  transformUserForVuex,
} from '@data/user'
import { transformExportGridDataForServer, transformDownloadForServer } from '@data/report'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { encodePublicId } from '@utils/public-id-codec'
import config from './config'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import { useUserCacheMethods } from '@/state/user/helpers'
import { portalPrefix, portalUrl } from '@utils/portal-path'

const { infoNotification } = useNotifications()
const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()
const __t = getModuleTranslator(config.translationKey)

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    const q = transformBatchQualForServer(
      [
        buildNameFilterQuery(qualificationFactors.name),
        buildRelationalQualificationStructure(
          'email',
          'contains',
          qualificationFactors.name,
          'string',
          'db'
        ),
      ],
      'or'
    )
    quals.push(q)
  }
  if (qualificationFactors.selectedName && qualificationFactors.selectedName.length) {
    quals.push(buildNameFilterQuery(qualificationFactors.selectedName, 'in'))
  }
  return buildFlatQualificationStructure(quals)
}

const verifiedQuery = (value) =>
  buildRelationalQualificationStructure('verified', 'equal', value, 'boolean', 'db')

const cxoUserQuery = (value) =>
  buildRelationalQualificationStructure('cxoUser', 'equal', value, 'boolean', 'db')

const deletedQuery = (value) =>
  buildRelationalQualificationStructure('removed', 'equal', value, 'boolean', 'db')

const blockedQuery = (value) =>
  buildRelationalQualificationStructure('disabled', 'equal', value, 'boolean', 'db')

const anonymizedQuery = (statuses, operator = 'in') =>
  buildRelationalQualificationStructure('anonymizeStatus', operator, statuses, 'enum', 'db')

export function getUsersSeatchByQualApi(type, filters, searchCriteria, limit, offset, params = {}) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('name' in filters && filters.name) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('selectedName' in filters && filters.selectedName) {
    qualDetails.push(buildNameFilterQuery(filters.selectedName))
  }
  if ('verified' in filters) {
    qualDetails.push(verifiedQuery(true))
  }
  if ('cxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
    qualDetails.push(cxoUserQuery(false))
  }
  if ('onlyCxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
  }
  if ('unverified' in filters) {
    qualDetails.push(verifiedQuery(false))
  }
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(anonymizedQuery(['requested', 'completed', 'failed'], 'not_in'))
  }
  if ('blocked' in filters) {
    qualDetails.push(blockedQuery(true))
  }
  if ('unblocked' in filters) {
    qualDetails.push(blockedQuery(false))
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  if ('anonymized' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(anonymizedQuery(['requested', 'completed', 'failed']))
  }
  if ('ids' in filters) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  if ('excludedIds' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('id', 'not_in', filters.excludedIds, 'long', 'db')
    )
  }
  return api
    .post(
      `${type}/user-management/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserForList),
        total: data.totalCount,
      }
    })
}

function buildUserSearchQuals(filters, searchCriteria, extraQuals = []) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('name' in filters && filters.name) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('selectedName' in filters && filters.selectedName) {
    qualDetails.push(buildNameFilterQuery(filters.selectedName))
  }
  if ('verified' in filters) {
    qualDetails.push(verifiedQuery(true))
  }
  if ('cxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
    qualDetails.push(cxoUserQuery(false))
  }
  if ('onlyCxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
  }
  if ('unverified' in filters) {
    qualDetails.push(verifiedQuery(false))
  }
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  if ('blocked' in filters) {
    qualDetails.push(blockedQuery(true))
  }
  if ('unblocked' in filters) {
    qualDetails.push(blockedQuery(false))
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  if ('ids' in filters) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  if ('excludedIds' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure('id', 'not_in', filters.excludedIds, 'long', 'db')
    )
  }
  qualDetails.push(...extraQuals)
  return qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined
}

function searchUsersByQual(url, filters, searchCriteria, limit, offset, params, extraQuals) {
  return api
    .post(
      url,
      { qualDetails: buildUserSearchQuals(filters, searchCriteria, extraQuals) },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserForList),
        total: data.totalCount,
      }
    })
}

export function getUsersApi(type, filters, searchCriteria, limit, offset, params = {}) {
  // Guests have no technician search access; never send the request for them.
  if (type === 'technician' && !isLoggedIn()) {
    return Promise.resolve({ items: [], total: 0 })
  }
  const portalQuals =
    isPortalLogin() && type === 'technician'
      ? [buildRelationalQualificationStructure('userType', 'equal', 'technician', 'enum', 'db')]
      : []
  return searchUsersByQual(
    portalUrl(`${type}/search/byqual`, '/cportal/user/search/byqual'),
    filters,
    searchCriteria,
    limit,
    offset,
    params,
    portalQuals
  )
}

// Picker column grid only: PII columns (alt contact no., VIP, ...) are served solely by the picker endpoint.
export function getUsersExtendedInfoApi(type, filters, searchCriteria, limit, offset, params = {}) {
  return searchUsersByQual(
    `${type}/picker/search/byqual`,
    filters,
    searchCriteria,
    limit,
    offset,
    params
  )
}

export function getUsersPublicApi(type, filters, searchCriteria, limit, offset, params = {}) {
  // Guests have no user search on the server; skip the request rather than draw a 401.
  if (!isLoggedIn()) {
    return Promise.resolve({ items: [], total: 0 })
  }
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('name' in filters && filters.name) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('selectedName' in filters && filters.selectedName) {
    qualDetails.push(buildNameFilterQuery(filters.selectedName))
  }
  if ('verified' in filters) {
    qualDetails.push(verifiedQuery(true))
  }
  if ('unverified' in filters) {
    qualDetails.push(verifiedQuery(false))
  }
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  if ('ids' in filters) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  return api
    .post(
      `${portalPrefix()}/user/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserForList),
        total: data.totalCount,
      }
    })
}

// Opt-in (6th arg `batch: true`) — used by the requester picker, which renders
// one per row in a list, each resolving its own id. Coalesces concurrent
// calls with the same non-id filters into one `id in (...)` request instead
// of one request per id; callers are unaffected, each still gets back only
// the ids it asked for. Every other caller of getRequestersApi is untouched —
// default is unbatched, exactly as before.
const _idLookupBatches = new Map()

function batchIdLookup(publicApi, filters, params) {
  const { ids: _mergedIds, ...batchedFilters } = filters
  const stableEntries = (requestOptions) =>
    Object.keys(requestOptions)
      .sort()
      .map((optionName) => [optionName, requestOptions[optionName] ?? null])
  const batchKey = JSON.stringify([publicApi, stableEntries(batchedFilters), stableEntries(params)])
  let batch = _idLookupBatches.get(batchKey)
  if (!batch) {
    batch = { ids: new Set(), waiters: [], scheduled: false }
    _idLookupBatches.set(batchKey, batch)
  }
  return new Promise((resolve, reject) => {
    filters.ids.forEach((id) => batch.ids.add(id))
    batch.waiters.push({ ids: filters.ids, resolve, reject })
    if (!batch.scheduled) {
      batch.scheduled = true
      Promise.resolve().then(() => {
        _idLookupBatches.delete(batchKey)
        const ids = Array.from(batch.ids)
        getRequestersApi(publicApi, { ...filters, ids }, ids.length || 10, 0, params)
          .then((data) => {
            batch.waiters.forEach(({ ids: wantedIds, resolve: resolveOne }) => {
              const items = (data.items || []).filter((item) => wantedIds.indexOf(item.id) >= 0)
              resolveOne({ items, total: items.length })
            })
          })
          .catch((error) => {
            batch.waiters.forEach(({ reject: rejectOne }) => rejectOne(error))
          })
      })
    }
  })
}

export function getRequestersApi(
  publicApi = false,
  filters,
  limit,
  offset,
  params = {},
  batch = false
) {
  // `!offset` because the merged request is one page-0 query over the union of
  // ids — a caller asking for a later page can't be served from it, so it falls
  // through to its own request rather than silently getting page 0.
  if (
    batch &&
    !offset &&
    filters.ids &&
    filters.ids.length &&
    !filters.name &&
    !filters.selectedName
  ) {
    return batchIdLookup(publicApi, filters, params)
  }
  const qualDetails = []
  if ('name' in filters && filters.name) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('selectedName' in filters && filters.selectedName) {
    if (Array.isArray(filters.selectedName)) {
      qualDetails.push(buildNameFilterQuery(filters.selectedName, 'in'))
    } else {
      qualDetails.push(buildNameFilterQuery(filters.selectedName))
    }
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  if ('ids' in filters && filters.ids.length) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  if ('allowToLogin' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'allowToLogin',
        'equal',
        filters.allowToLogin,
        'boolean',
        'db'
      )
    )
  }
  if ('excludedIds' in filters && filters.excludedIds.length) {
    qualDetails.push(
      buildRelationalQualificationStructure('id', 'not_in', filters.excludedIds, 'long', 'db')
    )
  }
  if ('cxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
    qualDetails.push(cxoUserQuery(false))
  }
  return api
    .post(
      `${publicApi ? '/public' : portalPrefix()}/requester/search`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserForList),
        total: data.totalCount,
      }
    })
}

export function restoreUsersApi(type, users, data, ignoreCount = false) {
  const payload = {
    userIds: users,
    ...(data && Object.keys(data).length
      ? {
          updateMap: data,
        }
      : {}),
  }
  return api.patch(`${type}/bulk/restore`, payload).then((data) => {
    if (data.successIds && data.successIds.length) {
      successToast(
        `${ignoreCount ? '' : data.successIds.length} ${__rootT(
          data.successIds.length > 1 ? 'restored_successfully_multiple' : 'restored_successfully',
          {
            resource: __rootTc(type, data.successIds.length),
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

export function blockUsersApi(type, users, isBlock) {
  return api
    .patch(
      `${type}/bulk/block`,
      {
        userIds: users,
      },
      {
        params: {
          isBlock: isBlock,
        },
      }
    )
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        if (isBlock === true) {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1 ? 'blocked_successfully_multiple' : 'blocked_successfully',
              {
                resource: __rootTc(type, data.successIds.length),
              }
            )}`
          )
        } else if (isBlock === false) {
          successToast(
            `${data.successIds.length} ${__rootT(
              data.successIds.length > 1
                ? 'unblocked_successfully_multiple'
                : 'unblocked_successfully',
              {
                resource: __rootTc(type, data.successIds.length),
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

export function bulkConvertUsersApi(type, users, usertype) {
  return api
    .patch(`/user/bulk/convert/${usertype}`, {
      userIds: users,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        if (type === 'requester') {
          successToast(__rootTc('convert_to_technician_successfully'))
        } else {
          successToast(__rootTc('convert_to_requester_successfully'))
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

export function createUserApi(type, data) {
  return api
    .post(`${type}`, transformUserForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc(type),
      }),
    })
    .then(transformUser)
}

export function changeSuperAdmin(data) {
  return api.post('/convert/superadmin', transformSuperAdminForServer(data), {
    message: __rootT('changed_successfully', {
      resource: __rootTc('super_admin'),
    }),
  })
}

export function getUserApi(type, id, params = {}) {
  const base = isPortalLogin() ? `/cportal/${type === 'technician' ? 'technician' : 'user'}` : type
  return api.get(`${base}/${encodePublicId(id)}`, params).then((u) => transformUser(u, type))
}

export function getUserByIdApi(type, id, params = {}) {
  return api
    .get(`${type}/user-management/${encodePublicId(id)}`, params)
    .then((u) => transformUser(u, type))
}

export function unLockUserApi(id) {
  return api.get(`/user/${encodePublicId(id)}/unlock`)
}

export function getGlobalUserApi(id, additionaParams = {}) {
  const { fetchCachedUser } = useUserCacheMethods()
  return fetchCachedUser(id, additionaParams)
}

export function updateUserApi(type, data, message) {
  return api
    .patch(
      `${portalPrefix()}/${type}${isPortalLogin() ? '' : `/${encodePublicId(data.id)}`}`,
      transformUserForServer(data),
      {
        message:
          message ||
          __rootT('updated_successfully', {
            resource: __rootTc(type),
          }),
      }
    )
    .then((u) => {
      const { setCachedUser } = useUserCacheMethods()
      const user = transformUser(u, type)
      setCachedUser(user)
      return user
    })
}

export function updateUserProfileApi(type, data, message, notify = true) {
  return api
    .patch(`${portalPrefix()}/user/profilesetting`, transformUserForServer(data), {
      notify,
      message:
        message ||
        __rootT('updated_successfully', {
          resource: __rootTc(type),
        }),
    })
    .then((u) => {
      const { setCachedUser } = useUserCacheMethods()
      const user = transformUser(u, type)
      setCachedUser(user)
      return user
    })
}

export function updateUserPartiallyApi(type, data, message, notify = true) {
  return api
    .patch(
      `${portalPrefix()}/${type}${isPortalLogin() ? '' : `/${encodePublicId(data.id)}`}`,
      data,
      {
        notify: false,
        message:
          message ||
          __rootT('updated_successfully', {
            resource: __rootTc(type),
          }),
      }
    )
    .then((u) => {
      const { setCachedUser } = useUserCacheMethods()
      const user = transformUser(u, type)
      setCachedUser(user)
      return user
    })
}

export function convertUserApi(type, data) {
  return api
    .get(`/user/${encodePublicId(data.id)}/convert/${data.userType}`, {
      message: __rootT('updated_successfully', {
        resource: __rootTc(type),
      }),
    })
    .then((res) => {
      const { removeCachedUser } = useUserCacheMethods()
      removeCachedUser(data.id)
      return res
    })
}

export function deleteUserApi(type, id) {
  return api
    .delete(`${type}/${encodePublicId(id)}`, {
      message: __rootT('archived_successfully', {
        resource: __rootTc(type),
      }),
    })
    .then((res) => {
      const { removeCachedUser } = useUserCacheMethods()
      removeCachedUser(id)
      return res
    })
}

export function bulkDeleteUserApi(type, ids) {
  return api
    .delete(`${type}/bulk/delete`, {
      data: {
        userIds: ids,
      },
    })
    .then((data) => {
      const { removeCachedUser } = useUserCacheMethods()
      ;(data.successIds || []).forEach((id) => removeCachedUser(id))
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'archived_successfully_multiple' : 'archived_successfully',
            {
              resource: __rootTc(type, data.successIds.length),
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

export function sendVerificationEmailApi(id) {
  return api.get(`/requester/sendactivation/email/${encodePublicId(id)}`, {
    message: __t('email_sent_successfully'),
  })
}

export function searchUserByEmailApi(
  publicApi = false,
  filters,
  value,
  isEmail,
  additionalParams = {}
) {
  const qualDetails = []
  if ('name' in filters && filters.name) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('selectedName' in filters && filters.selectedName) {
    if (Array.isArray(filters.selectedName)) {
      qualDetails.push(buildNameFilterQuery(filters.selectedName, 'in'))
    } else {
      qualDetails.push(buildNameFilterQuery(filters.selectedName))
    }
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  if ('ids' in filters && filters.ids.length) {
    qualDetails.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }
  if ('allowToLogin' in filters) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'allowToLogin',
        'equal',
        filters.allowToLogin,
        'boolean',
        'db'
      )
    )
  }
  if ('excludedIds' in filters && filters.excludedIds.length) {
    qualDetails.push(
      buildRelationalQualificationStructure('id', 'not_in', filters.excludedIds, 'long', 'db')
    )
  }
  if ('cxoUser' in filters) {
    qualDetails.push(cxoUserQuery(true))
    qualDetails.push(cxoUserQuery(false))
  }
  return api
    .post(
      `${
        publicApi ? '/public' : portalPrefix()
      }/requester/search/email?fullObject=true&query=${encodeURIComponent(value)}`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          ...additionalParams,
        },
      }
    )
    .then((data) => {
      return {
        items: (data || []).map(transformUserForVuex),
        responseSearchTerm: value,
      }
    })
}

export function exportUsersApi(filters, searchCriteria, data) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('name' in filters) {
    qualDetails.push(buildNameFilterQuery(filters.name))
  }
  if ('verified' in filters) {
    qualDetails.push(verifiedQuery(true))
  }
  if ('unverified' in filters) {
    qualDetails.push(verifiedQuery(false))
  }
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  if ('blocked' in filters) {
    qualDetails.push(blockedQuery(true))
  }
  if ('unblocked' in filters) {
    qualDetails.push(blockedQuery(false))
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  return api.post(
    '/analytics/export/griddata',
    {
      ...transformExportGridDataForServer(data),
      qualification: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
    },
    {
      message: __rootT('export_successfully', {
        resource: __rootTc(data.model),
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

export function getManagersApi(userId, filter, limit, offset, urlParams = {}) {
  return api
    .post(
      portalUrl(
        `/user/manager/${encodePublicId(userId)}`,
        `/cportal/user/manager/${encodePublicId(userId)}`
      ),
      {
        qualDetails: filter.selectedName || filter.name ? buildQualifications(filter) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...urlParams,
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

export function getActiveTechniciansApi() {
  return api.get('/technician/active/list')
}
export function userMfaReserApi(id) {
  return api.post(`/user/${encodePublicId(id)}/mfa/reset`, {})
}
export function mfaRegenerateRecoveyCodeApi(token) {
  return api.post(
    `/mfa/regenerate/recoverycode`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )
}

export function bulkUpdateApi(type, ids, data, ignoreCount = false) {
  const payload = {
    objectIds: ids,
    updateMap: data,
  }
  return api
    .patch(`/user/bulk/update`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${ignoreCount ? '' : data.successIds.length} ${__rootT('data_cleared_successfully', {
            resource: __rootTc(type, data.successIds.length),
          })}`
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

/**
 * Bulk Update for the Technicians / Requesters list pages.
 *
 * Hits the user-type specific endpoint rather than the generic `/user/bulk/update`: the server
 * resolves technician vs requester group type from the route it was called on, so posting a
 * technician selection to the requester route would read the wrong side of the group table.
 * The append-to-existing flags are request options, not user properties, so they travel as
 * siblings of `updateMap`.
 */
export function bulkUpdateUserApi(type, ids, data, options = {}) {
  const payload = {
    objectIds: ids,
    updateMap: data,
    appendGroups: Boolean(options.appendGroups),
    appendRoles: Boolean(options.appendRoles),
    appendAccessScopes: Boolean(options.appendAccessScopes),
  }
  return api
    .patch(`${type}/bulk/update`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT('updated_successfully', {
            resource: __rootTc(type, data.successIds.length),
          })}`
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

export function bulkUpdateAnonymizeApi(type, ids, data, ignoreCount = false) {
  const payload = {
    objectIds: ids,
    updateMap: data,
  }
  return api
    .patch(`/user/bulk/update`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${ignoreCount ? '' : data.successIds.length} ${__rootT('user_anonymize_requested', {
            resource: __rootTc(type, data.successIds.length),
          })}`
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

export function downloadUsersApi(moduleName, filters, data) {
  const qualDetails = [...((data.qualification || {}).quals || [])]
  if ('verified' in filters) {
    qualDetails.push(verifiedQuery(true))
  }
  if ('unverified' in filters) {
    qualDetails.push(verifiedQuery(false))
  }
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  if ('blocked' in filters) {
    qualDetails.push(blockedQuery(true))
  }
  if ('unblocked' in filters) {
    qualDetails.push(blockedQuery(false))
  }
  if ('archivedAndUnarchived' in filters) {
    qualDetails.push(deletedQuery(true))
    qualDetails.push(deletedQuery(false))
  }
  return api
    .post(
      `analytics/download/${moduleName}/list`,
      transformDownloadForServer({
        ...data,
        qualification: buildFlatQualificationStructure(qualDetails),
      })
    )
    .then((data) => {
      showFileGenerationNotification(
        infoNotification,
        `${__rootTc('file_generation_iniated')}`,
        data,
        {
          referenceId: __rootTc('reference_id'),
          copy: __rootTc('copy'),
          copied: __rootTc('copied'),
        },
        'info-notification'
      )
    })
    .catch((error) => {
      if ((error.response || {}).status === 429) {
        errorToast(__rootTc('too_many_download_process_requests'))
      }
      if ((error.response || {}).status === 500) {
        const reader = new Response(error.response.data).text()
        reader.then((d) => {
          const message = JSON.parse(d).userMessage
          errorToast(message)
        })
      }
    })
}
