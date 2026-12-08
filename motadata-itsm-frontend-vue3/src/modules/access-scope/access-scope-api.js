import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  transformAvailableQualification,
} from '@/data/qualification'
import { getRootPluaralTranslator, getRootTranslator } from '@/utils/get-module-translator'
import api from '@/api'
import { transformAccessScope, transformAccessScopeForServer } from '@/data/access-scope'
import { getTechnicianGroupsApi } from '@/modules/user-groups/user-groups-api'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const BASE_URL = '/accessscope'

export const getAccessScopesApi = (filters, limit, offset) => {
  const quals = []

  if (filters?.name) {
    quals.push(
      buildRelationalQualificationStructure('name', 'contains', filters.name, 'string', 'db')
    )
  }

  if (filters?.filterType) {
    quals.push(
      buildRelationalQualificationStructure(
        'enabled',
        'equal',
        filters.filterType === 'enabled',
        'boolean',
        'db'
      )
    )
  }

  if (filters?.defaultScope) {
    quals.push(
      buildRelationalQualificationStructure('defaultScope', 'equal', true, 'boolean', 'db')
    )
  }

  if (filters && 'ids' in filters) {
    quals.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  }

  return api
    .post(
      `${BASE_URL}/search/byqual`,
      { qualDetails: quals.length ? buildFlatQualificationStructure(quals) : undefined },
      { params: { offset: offset || 0, size: limit === undefined ? 100 : limit } }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformAccessScope),
      total: data.totalCount,
    }))
}

// The scope store caches names, enabled state and the dropdown page; any change clears it.
const clearScopeCache = (response) => {
  useAccessScopeMethods().invalidateAccessScopes()
  return response
}

export const getAccessScopeApi = (id) => api.get(`${BASE_URL}/${id}`).then(transformAccessScope)

export const createAccessScopeApi = (data, holders) =>
  api
    .post(BASE_URL, transformAccessScopeForServer(data, holders), {
      message: __rootT('created_successfully', { resource: __rootTc('access_scope') }),
    })
    .then(clearScopeCache)

const patchAccessScope = (id, body) =>
  api
    .patch(`${BASE_URL}/${id}`, body, {
      message: __rootT('updated_successfully', { resource: __rootTc('access_scope') }),
    })
    .then(clearScopeCache)

export const updateAccessScopeApi = (id, data, holders) =>
  patchAccessScope(id, transformAccessScopeForServer(data, holders))

// The server refuses to disable a scope technicians or groups still hold.
export const setAccessScopeEnabledApi = (id, enabled) => patchAccessScope(id, { enabled })

// Technicians created without a scope get every scope flagged as default.
export const setAccessScopeDefaultApi = (id, defaultScope) => patchAccessScope(id, { defaultScope })

// What the selected technician groups give: each scope id with the groups it comes from, so the
// technician form can lock those scopes and say where they came from. The resolve endpoint knows
// group ids only, so the names come from a second read.
export const getGroupsAccessScopesApi = (groupIds) => {
  if (!groupIds.length) return Promise.resolve([])
  return api
    .post(`${BASE_URL}/groups`, { objectIds: groupIds }, { notify: false })
    .then(async (rows) => {
      const withScopes = (rows || []).filter((row) => (row.scopes || []).length)
      if (!withScopes.length) return []

      const groupIds = withScopes.map((row) => row.groupId)
      const { items: groups } = await getTechnicianGroupsApi(
        [buildRelationalQualificationStructure('id', 'in', groupIds, 'long', 'db')],
        groupIds.length
      )
      const groupNameById = new Map(groups.map((group) => [group.id, group.name]))
      const byScope = new Map()
      withScopes.forEach((row) => {
        const groupName = groupNameById.get(row.groupId)
        row.scopes.forEach((scope) => {
          const entry = byScope.get(scope.id) || { scopeId: scope.id, groupNames: [] }
          if (groupName) entry.groupNames.push(groupName)
          byScope.set(scope.id, entry)
        })
      })
      return [...byScope.values()]
    })
}

// The server refuses to delete a scope technicians or groups still hold.
export const deleteAccessScopeApi = (id) =>
  api
    .delete(`${BASE_URL}/${id}`, {
      message: __rootT('removed_successfully', { resource: __rootTc('access_scope') }),
    })
    .then(clearScopeCache)

const supportedDataCache = {}

// Every module entry asks for its own condition fields; cache per module so repeats cost nothing.
export const getSupportedDataApi = (moduleName) => {
  if (!supportedDataCache[moduleName]) {
    supportedDataCache[moduleName] = api
      .get(`${moduleName}/accessscope/supportQual`)
      .then((data) => Object.freeze((data || []).map(transformAvailableQualification)))
      .catch((e) => {
        delete supportedDataCache[moduleName]
        throw e
      })
  }
  return supportedDataCache[moduleName]
}
