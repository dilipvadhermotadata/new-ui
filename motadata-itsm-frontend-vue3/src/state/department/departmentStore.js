import { defineStore } from 'pinia'
import { fetchDepartmentsApi } from './api'
import { isLoggedIn } from '@utils/auth'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'
import Constants from '@constants'

let _lastLoggedIn

export const useDepartmentStore = defineStore('department', {
  state: () => ({
    departments: [],
  }),
  getters: {
    departmentOptions: (state) => state.departments,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      // Hierarchy config drives only-leaf-node-selectable in the pickers; hydrate it
      // here so it is available outside the admin drawer. Must run before the cached
      // early-return below, or a warm department cache would leave the config empty.
      const departmentConfigStore = useDepartmentConfigStore()
      if (!departmentConfigStore.departmentConfig.id) {
        departmentConfigStore.fetchConfig()
      }

      const { force, ...params } = opts
      const currentLoggedIn = isLoggedIn()
      const loginChanged = _lastLoggedIn !== undefined && _lastLoggedIn !== currentLoggedIn
      if (this.departments.length && !force && !loginChanged) return
      const data = await fetchDepartmentsApi(false, params)
      this.departments = Object.freeze(data)
      _lastLoggedIn = currentLoggedIn
    },
    destroy() {
      this.departments = []
      _lastLoggedIn = undefined
    },
  },
})

export const useDepartmentConfigStore = defineStore('departmentConfig', {
  state: () => ({
    departmentConfig: {},
  }),
  getters: {
    allowedRequestLeafNode: (state) => state.departmentConfig.allowedRequestLeafNode,
    allowedProblemLeafNode: (state) => state.departmentConfig.allowedProblemLeafNode,
    allowedChangeLeafNode: (state) => state.departmentConfig.allowedChangeLeafNode,
    allowedReleaseLeafNode: (state) => state.departmentConfig.allowedReleaseLeafNode,
    reportHierarchy: (state) => state.departmentConfig.reportHierarchy,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetchConfig()
      }
    },
    async fetchConfig() {
      const data = await getHierarchyConfigApi(Constants.DEPARTMENT)
      this.departmentConfig = Object.freeze(data)
    },
    destroy() {
      this.departmentConfig = {}
    },
  },
})
