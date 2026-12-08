import { computed } from 'vue'
import { useStatusStore } from './statusStore'
import Constants from '@constants'

export function useStatusComputed() {
  const statusStore = useStatusStore()

  return {
    // Request status
    requestStatus: computed(() => statusStore.getRequestStatus),
    requestFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findRequestStatus(statusName, changeStage)
    ),

    // Problem status
    problemStatus: computed(() => statusStore.getProblemStatus),
    problemFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findProblemStatus(statusName, changeStage)
    ),

    // Change status
    changeStatus: computed(() => statusStore.getChangeStatus),
    changeFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findChangeStatus(statusName, changeStage)
    ),
    changeFindStatusFromId: computed(() => (id) => statusStore.findChangeStatusFromId(id)),

    // Release status
    releaseStatus: computed(() => statusStore.getReleaseStatus),
    releaseFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findReleaseStatus(statusName, changeStage)
    ),
    releaseFindStatusFromId: computed(() => (id) => statusStore.findReleaseStatusFromId(id)),

    // Task status
    taskStatus: computed(() => statusStore.getTaskStatus),
    taskFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findTaskStatus(statusName, changeStage)
    ),

    // Asset status
    assetStatus: computed(() => statusStore.getAssetStatus),
    assetFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findAssetStatus(statusName, changeStage)
    ),

    // CMDB status
    cmdbStatus: computed(() => statusStore.getCmdbStatus),
    cmdbFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findCmdbStatus(statusName, changeStage)
    ),

    // Purchase status
    purchaseStatus: computed(() => statusStore.getPurchaseStatus),
    purchaseFindStatus: computed(
      () => (statusName, changeStage) => statusStore.findPurchaseStatus(statusName, changeStage)
    ),
    purchaseFindStatusFromId: computed(() => (id) => statusStore.findPurchaseStatusFromId(id)),

    // Asset movement status
    asset_movementStatus: computed(() => statusStore.getAssetMovementStatus),
    asset_movementFindStatus: computed(
      () => (statusName, changeStage) =>
        statusStore.findAssetMovementStatus(statusName, changeStage)
    ),
    asset_movementFindStatusFromId: computed(
      () => (id) => statusStore.findAssetMovementStatusFromId(id)
    ),
  }
}

export function useStatusMethods() {
  const statusStore = useStatusStore()

  return {
    // Request methods
    fetchRequestStatus(params) {
      return statusStore.fetchRequestStatus(params)
    },

    // Problem methods
    fetchProblemStatus(params) {
      return statusStore.fetchProblemStatus(params)
    },

    // Change methods
    fetchChangeStatus(params) {
      return statusStore.fetchChangeStatus(params)
    },

    // Release methods
    fetchReleaseStatus(params) {
      return statusStore.fetchReleaseStatus(params)
    },

    // Task methods
    fetchTaskStatus(params) {
      return statusStore.fetchTaskStatus(params)
    },

    // Asset methods
    fetchAssetStatus(params) {
      return statusStore.fetchAssetStatus(params)
    },

    // CMDB methods
    fetchCmdbStatus(params) {
      return statusStore.fetchCmdbStatus(params)
    },

    // Purchase methods
    fetchPurchaseStatus(params) {
      return statusStore.fetchPurchaseStatus(params)
    },

    // Asset movement methods
    fetchAsset_movementStatus(params) {
      return statusStore.fetchAssetMovementStatus(params)
    },

    // Generic methods
    getStatusesByModule(moduleName) {
      return statusStore.getStatusesByModule(moduleName)
    },
    fetch(moduleName, params) {
      return statusStore.fetch(moduleName, params)
    },
    init() {
      return statusStore.init()
    },
    destroy() {
      return statusStore.destroy()
    },

    // Find status methods
    findStatus(moduleName, statusName, changeStage) {
      return statusStore.findStatus(moduleName, statusName, changeStage)
    },
    findStatusFromId(moduleName, id) {
      return statusStore.findStatusFromId(moduleName, id)
    },

    // Convenience find methods for each module
    findRequestStatus(statusName, changeStage) {
      return statusStore.findRequestStatus(statusName, changeStage)
    },
    findProblemStatus(statusName, changeStage) {
      return statusStore.findProblemStatus(statusName, changeStage)
    },
    findChangeStatus(statusName, changeStage) {
      return statusStore.findChangeStatus(statusName, changeStage)
    },
    findReleaseStatus(statusName, changeStage) {
      return statusStore.findReleaseStatus(statusName, changeStage)
    },
    findAssetStatus(statusName, changeStage) {
      return statusStore.findAssetStatus(statusName, changeStage)
    },
    findCmdbStatus(statusName, changeStage) {
      return statusStore.findCmdbStatus(statusName, changeStage)
    },
    findPurchaseStatus(statusName, changeStage) {
      return statusStore.findPurchaseStatus(statusName, changeStage)
    },
    findTaskStatus(statusName, changeStage) {
      return statusStore.findTaskStatus(statusName, changeStage)
    },
    findAssetMovementStatus(statusName, changeStage) {
      return statusStore.findAssetMovementStatus(statusName, changeStage)
    },
  }
}
