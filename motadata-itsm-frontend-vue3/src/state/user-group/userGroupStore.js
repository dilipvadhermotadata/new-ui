import { defineStore } from 'pinia'
import { fetchUserGroupsApi, fetchAllUserGroupsListApi } from './api'
import { isLoggedIn } from '@utils/auth'
import { getRootPluaralTranslator } from '@utils/get-module-translator'

const __tc = getRootPluaralTranslator()

const _lastLoggedInByType = {}
// Pickers mount in lists (one per row) and all fetch lazily — collapse the burst into one request.
const _inflightByType = {}

// Bumped by destroy(); a response from an earlier era is dropped rather than
// written back into the state that logout just cleared.
let _generation = 0

const dedupedFetch = (type, run) => {
  const request = run().finally(() => {
    if (_inflightByType[type] === request) delete _inflightByType[type]
  })
  _inflightByType[type] = request
  return request
}

export const useUserGroupStore = defineStore('userGroup', {
  state: () => ({
    requesterGroups: [],
    technicianGroups: [],
    userGroups: [],
  }),
  getters: {
    requesterGroupsOptions: (state) => [
      { key: 0, id: 0, name: __tc('unassigned') },
      ...(state.requesterGroups || []).map((p) => ({ key: p.id, text: p.name })),
    ],
    technicianGroupsOptions: (state) => [
      { key: 0, id: 0, name: __tc('unassigned') },
      ...(state.technicianGroups || []).map((p) => ({ key: p.id, text: p.name })),
    ],
    userGroupsOptions: (state) => [
      { key: 0, id: 0, name: __tc('unassigned') },
      ...(state.userGroups || []).map((p) => ({ key: p.id, text: p.name })),
    ],
    getRequesterGroupById: (state) => (groupId) =>
      state.requesterGroups.find(({ id }) => id === groupId),
    getTechnicianGroupById: (state) => (groupId) =>
      state.technicianGroups.find(({ id }) => id === groupId),
    getUserGroupById: (state) => (groupId) => state.userGroups.find(({ id }) => id === groupId),
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await Promise.all([
          this.fetchRequesterGroups(),
          this.fetchTechnicianGroups(),
          this.fetchUserGroups(),
        ])
      }
    },
    async fetchRequesterGroups(opts = {}) {
      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const loginChanged =
        _lastLoggedInByType.requester !== undefined &&
        _lastLoggedInByType.requester !== currentLoggedIn
      if (this.requesterGroups.length && !force && !loginChanged) return
      if (_inflightByType.requester && !force) return _inflightByType.requester
      const era = _generation
      const data = await dedupedFetch('requester', () => fetchUserGroupsApi('requester', params))
      if (era !== _generation) return
      this.requesterGroups = Object.freeze(data)
      _lastLoggedInByType.requester = currentLoggedIn
      return data
    },
    async fetchTechnicianGroups(opts = {}) {
      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const loginChanged =
        _lastLoggedInByType.technician !== undefined &&
        _lastLoggedInByType.technician !== currentLoggedIn
      if (this.technicianGroups.length && !force && !loginChanged) return
      if (_inflightByType.technician && !force) return _inflightByType.technician
      const era = _generation
      const data = await dedupedFetch('technician', () => fetchUserGroupsApi('technician', params))
      if (era !== _generation) return
      this.technicianGroups = Object.freeze(data)
      _lastLoggedInByType.technician = currentLoggedIn
      return data
    },
    async fetchUserGroups(opts = {}) {
      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const loginChanged =
        _lastLoggedInByType.user !== undefined && _lastLoggedInByType.user !== currentLoggedIn
      if (this.userGroups.length && !force && !loginChanged) return
      if (_inflightByType.user && !force) return _inflightByType.user
      const era = _generation
      const data = await dedupedFetch('user', () => fetchAllUserGroupsListApi(params))
      if (era !== _generation) return
      this.userGroups = Object.freeze(data)
      _lastLoggedInByType.user = currentLoggedIn
      return data
    },
    destroy() {
      _generation += 1
      this.requesterGroups = []
      this.technicianGroups = []
      this.userGroups = []
      Object.keys(_lastLoggedInByType).forEach((k) => delete _lastLoggedInByType[k])
      Object.keys(_inflightByType).forEach((k) => delete _inflightByType[k])
    },
  },
})
