import { defineStore } from 'pinia'
import { fetchStatusesApi } from './api'
import GroupBy from 'lodash/groupBy'
import Constants from '@constants'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { getRootPluaralTranslator } from '@utils/get-module-translator'
import { useLicenseStore } from '@/state/license/licenseStore'

const __tc = getRootPluaralTranslator()

// Modules that actually have status API endpoints (matches Vue 2 status module registrations)
const STATUS_SUPPORTED_MODULES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
  Constants.CMDB,
  Constants.PURCHASE,
  Constants.TASK,
  Constants.ASSET_MOVEMENT,
]

const orderedStages = ['submitted', 'planning', 'approval', 'implementation', 'review', 'close']

const releaseOrderedStages = [
  'submitted',
  'planning',
  'approval',
  'build',
  'testing',
  'deployment',
  'review',
  'close',
]

const assetMovementOrderedStages = [
  'request_transfer',
  'transfer_approval',
  'initiate_transfer',
  'receive_transfer',
  'request_return',
  'return_approval',
  'initiate_return',
  'receive_return',
  'complete',
]

const _lastPortalLoginByModule = {}
const _pendingByModule = new Map()

export const useStatusStore = defineStore('status', {
  state: () => ({
    // Store statuses by module name
    statuses: {},
  }),

  getters: {
    // Dynamic getter that returns statuses for any module
    getStatusesByModule: (state) => (moduleName) => {
      const statuses = state.statuses[moduleName] || []
      return statuses.map((p) => ({
        color: p.color,
        key: p.id,
        text:
          isPortalLogin() && moduleName === Constants.REQUEST ? p.supportPortalStatusName : p.name,
        systemName: p.systemName,
        archived: p.archived,
        default: p.default,
        runSla: p.runSla,
        stage: p.stage,
        id: p.id,
        name: p.name,
      }))
    },

    // Special getters for modules with stages
    getChangeStatus: (state) => {
      const statuses = state.statuses[Constants.CHANGE] || []
      const status = statuses.map((p) => ({
        color: p.color,
        key: p.id,
        text: `${p.stage ? __tc(p.stage) : ''}: ${p.name}`,
        systemName: p.systemName,
        name: p.name,
        archived: p.archived,
        default: p.default,
        runSla: p.runSla,
        stage: p.stage,
        id: p.id,
      }))
      const groupedStatus = GroupBy(status, 'stage')
      let stageWiseStatus = []
      orderedStages.forEach((stage) => {
        if (groupedStatus[stage]) {
          const ss = groupedStatus[stage]
          stageWiseStatus = stageWiseStatus.concat(ss)
        }
      })
      return stageWiseStatus
    },

    getReleaseStatus: (state) => {
      const statuses = state.statuses[Constants.RELEASE] || []
      const status = statuses.map((p) => ({
        color: p.color,
        key: p.id,
        text: `${p.stage ? __tc(p.stage) : ''}: ${p.name}`,
        systemName: p.systemName,
        name: p.name,
        archived: p.archived,
        default: p.default,
        runSla: p.runSla,
        stage: p.stage,
        id: p.id,
      }))
      const groupedStatus = GroupBy(status, 'stage')
      let stageWiseStatus = []
      releaseOrderedStages.forEach((stage) => {
        if (groupedStatus[stage]) {
          const ss = groupedStatus[stage]
          stageWiseStatus = stageWiseStatus.concat(ss)
        }
      })
      return stageWiseStatus
    },

    getAssetMovementStatus: (state) => {
      const statuses = state.statuses[Constants.ASSET_MOVEMENT] || []
      const status = statuses.map((p) => ({
        color: p.color,
        key: p.id,
        text: `${p.stage ? `${__tc(p.stage)}:` : ''} ${p.name}`,
        systemName: p.systemName,
        name: p.name,
        archived: p.archived,
        default: p.default,
        runSla: p.runSla,
        stage: p.stage,
        id: p.id,
      }))
      const groupedStatus = GroupBy(status, 'stage')
      let stageWiseStatus = status.filter((s) => !s.stage)
      assetMovementOrderedStages.forEach((stage) => {
        if (groupedStatus[stage]) {
          const ss = groupedStatus[stage]
          stageWiseStatus = stageWiseStatus.concat(ss)
        }
      })
      return stageWiseStatus
    },

    // Individual module getters for backward compatibility
    getRequestStatus: (state) => {
      return (
        state.statuses[Constants.REQUEST]?.map((p) => ({
          color: p.color,
          key: p.id,
          text:
            isPortalLogin() && Constants.REQUEST === Constants.REQUEST
              ? p.supportPortalStatusName
              : p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },

    getProblemStatus: (state) => {
      return (
        state.statuses[Constants.PROBLEM]?.map((p) => ({
          color: p.color,
          key: p.id,
          text:
            isPortalLogin() && Constants.PROBLEM === Constants.REQUEST
              ? p.supportPortalStatusName
              : p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },

    getAssetStatus: (state) => {
      return (
        state.statuses[Constants.ASSET]?.map((p) => ({
          color: p.color,
          key: p.id,
          text: p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },

    getCmdbStatus: (state) => {
      return (
        state.statuses[Constants.CMDB]?.map((p) => ({
          color: p.color,
          key: p.id,
          text: p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },

    getPurchaseStatus: (state) => {
      return (
        state.statuses[Constants.PURCHASE]?.map((p) => ({
          color: p.color,
          key: p.id,
          text: p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },

    getTaskStatus: (state) => {
      return (
        state.statuses[Constants.TASK]?.map((p) => ({
          color: p.color,
          key: p.id,
          text: p.name,
          systemName: p.systemName,
          archived: p.archived,
          default: p.default,
          runSla: p.runSla,
          id: p.id,
          name: p.name,
        })) || []
      )
    },
  },

  actions: {
    async init() {
      if (isLoggedIn()) {
        const licenseStore = useLicenseStore()
        const availableModules = licenseStore.availableModules
        const assetChildModules =
          availableModules.indexOf(Constants.ASSET) >= 0 ? [Constants.ASSET_MOVEMENT] : []

        // Only fetch for modules that have status API endpoints
        const modulesToFetch = [...availableModules, ...assetChildModules, Constants.TASK].filter(
          (m) => STATUS_SUPPORTED_MODULES.indexOf(m) >= 0
        )

        await Promise.all(modulesToFetch.map((moduleName) => this.fetch(moduleName)))
      }
    },

    async fetch(moduleName, opts = {}) {
      const { force, ...params } = opts
      const currentPortal = isPortalLogin()
      const lastPortal = _lastPortalLoginByModule[moduleName]
      const portalChanged = lastPortal !== undefined && lastPortal !== currentPortal
      if (this.statuses[moduleName] && !force && !portalChanged) return this.statuses[moduleName]
      const licenseStore = useLicenseStore()
      const availableModules = licenseStore.availableModules
      const assetChildModules =
        availableModules.indexOf(Constants.ASSET) >= 0 ? [Constants.ASSET_MOVEMENT] : []

      if (
        STATUS_SUPPORTED_MODULES.indexOf(moduleName) >= 0 &&
        [...availableModules, ...assetChildModules, Constants.TASK].indexOf(moduleName) >= 0
      ) {
        // Table rows all mount before the first response, so they must share one request.
        const key = `${moduleName}:${currentPortal}`
        const shareable = !force && !Object.keys(params).length
        if (shareable && _pendingByModule.has(key)) return _pendingByModule.get(key)

        const request = (async () => {
          try {
            const data = await fetchStatusesApi(moduleName, true, params)
            this.statuses[moduleName] = Object.freeze(data)
            _lastPortalLoginByModule[moduleName] = currentPortal
            return data
          } catch (error) {
            console.error(`Failed to fetch status for ${moduleName}:`, error)
            return []
          }
        })()
        if (shareable) {
          _pendingByModule.set(key, request)
          // destroy() can clear the map and a newer request can take the key; only drop our own entry.
          request.finally(() => {
            if (_pendingByModule.get(key) === request) _pendingByModule.delete(key)
          })
        }
        return request
      } else {
        return Promise.resolve([])
      }
    },

    destroy() {
      this.statuses = {}
      _pendingByModule.clear()
      Object.keys(_lastPortalLoginByModule).forEach((k) => delete _lastPortalLoginByModule[k])
    },

    // Helper methods for finding statuses
    findStatus(moduleName, statusName, changeStage) {
      const statuses = this.statuses[moduleName] || []
      return statuses.find(
        ({ systemName, stage }) =>
          (systemName || '').toLowerCase() === (statusName || '').toLowerCase() &&
          (changeStage ? (stage || '').toLowerCase() === changeStage.toLowerCase() : true)
      )
    },

    findStatusFromId(moduleName, id) {
      const statuses = this.statuses[moduleName] || []
      return statuses.find((s) => s.id === id)
    },

    // Convenience methods for each module type (following Vue 2 helpers pattern)
    fetchRequestStatus(params) {
      return this.fetch(Constants.REQUEST, params)
    },
    fetchProblemStatus(params) {
      return this.fetch(Constants.PROBLEM, params)
    },
    fetchChangeStatus(params) {
      return this.fetch(Constants.CHANGE, params)
    },
    fetchReleaseStatus(params) {
      return this.fetch(Constants.RELEASE, params)
    },
    fetchAssetStatus(params) {
      return this.fetch(Constants.ASSET, params)
    },
    fetchCmdbStatus(params) {
      return this.fetch(Constants.CMDB, params)
    },
    fetchPurchaseStatus(params) {
      return this.fetch(Constants.PURCHASE, params)
    },
    fetchTaskStatus(params) {
      return this.fetch(Constants.TASK, params)
    },
    fetchAssetMovementStatus(params) {
      return this.fetch(Constants.ASSET_MOVEMENT, params)
    },

    findRequestStatus(statusName, changeStage) {
      return this.findStatus(Constants.REQUEST, statusName, changeStage)
    },
    findProblemStatus(statusName, changeStage) {
      return this.findStatus(Constants.PROBLEM, statusName, changeStage)
    },
    findChangeStatus(statusName, changeStage) {
      return this.findStatus(Constants.CHANGE, statusName, changeStage)
    },
    findReleaseStatus(statusName, changeStage) {
      return this.findStatus(Constants.RELEASE, statusName, changeStage)
    },
    findAssetStatus(statusName, changeStage) {
      return this.findStatus(Constants.ASSET, statusName, changeStage)
    },
    findCmdbStatus(statusName, changeStage) {
      return this.findStatus(Constants.CMDB, statusName, changeStage)
    },
    findPurchaseStatus(statusName, changeStage) {
      return this.findStatus(Constants.PURCHASE, statusName, changeStage)
    },
    findTaskStatus(statusName, changeStage) {
      return this.findStatus(Constants.TASK, statusName, changeStage)
    },
    findAssetMovementStatus(statusName, changeStage) {
      return this.findStatus(Constants.ASSET_MOVEMENT, statusName, changeStage)
    },

    findRequestStatusFromId(id) {
      return this.findStatusFromId(Constants.REQUEST, id)
    },
    findProblemStatusFromId(id) {
      return this.findStatusFromId(Constants.PROBLEM, id)
    },
    findChangeStatusFromId(id) {
      return this.findStatusFromId(Constants.CHANGE, id)
    },
    findReleaseStatusFromId(id) {
      return this.findStatusFromId(Constants.RELEASE, id)
    },
    findAssetStatusFromId(id) {
      return this.findStatusFromId(Constants.ASSET, id)
    },
    findCmdbStatusFromId(id) {
      return this.findStatusFromId(Constants.CMDB, id)
    },
    findPurchaseStatusFromId(id) {
      return this.findStatusFromId(Constants.PURCHASE, id)
    },
    findTaskStatusFromId(id) {
      return this.findStatusFromId(Constants.TASK, id)
    },
    findAssetMovementStatusFromId(id) {
      return this.findStatusFromId(Constants.ASSET_MOVEMENT, id)
    },
  },
})
