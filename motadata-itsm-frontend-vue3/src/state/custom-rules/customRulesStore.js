import { defineStore } from 'pinia'
import Constants from '@constants'
import { requiredNoteRulesApi, dialogRulesApi, worklogRulesApi, assetCustomRulesApi } from './api'

export const useCustomRulesStore = defineStore('customRules', {
  state: () => ({
    fields: {},
    qualifiedFields: {},
    dialogFields: {},
    qualifiedDialogFields: {},
    worklogAccess: {},
    assetManualUpdateRules: {},
  }),
  getters: {
    getFields: (state) => (moduleName) => state.fields[moduleName] || [],
    getQualifiedFields: (state) => (moduleName) => state.qualifiedFields[moduleName] || {},
    fieldRequiresNote: (state) => (moduleName, field) =>
      (state.fields[moduleName] || []).includes(field),
    getDialogFields: (state) => (moduleName) => state.dialogFields[moduleName] || [],
    getQualifiedDialogFields: (state) => (moduleName) =>
      state.qualifiedDialogFields[moduleName] || {},
    fieldDialog: (state) => (moduleName, field) =>
      (state.dialogFields[moduleName] || []).includes(field),
    getWorklogAccess: (state) => (moduleName) => state.worklogAccess[moduleName] || '',
    // Aliases for dynamic access
    asset_hardwareAskForApproval: (state) =>
      (state.assetManualUpdateRules || {}).askApprovalForHardwareAsset,
    asset_non_itAskForApproval: (state) =>
      (state.assetManualUpdateRules || {}).askApprovalForNonITAsset,
  },
  actions: {
    async fetch(moduleName, opts = {}) {
      const { force, ...params } = opts
      if (this.fields[moduleName] && !force) return
      if (moduleName === Constants.ASSET) {
        const data = await assetCustomRulesApi(params)
        this.assetManualUpdateRules = data
      } else if (moduleName === Constants.KNOWLEDGE) {
        // Knowledge only supports closure rules (publish/delete/restore)
        // Note, dialog, and worklog rules are not supported by the server
        return
      } else {
        // Fetch all APIs in parallel for better performance
        const [noteData, dialogData, worklogData] = await Promise.all([
          requiredNoteRulesApi(moduleName, params),
          dialogRulesApi(moduleName, params),
          moduleName !== Constants.PURCHASE
            ? worklogRulesApi(moduleName, params)
            : Promise.resolve(null),
        ])

        this.fields[moduleName] = noteData.items.map((i) => `${i}`)
        this.qualifiedFields[moduleName] = noteData.ruleInfo

        this.dialogFields[moduleName] = dialogData.items.map((i) => `${i}`)
        this.qualifiedDialogFields[moduleName] = dialogData.ruleInfo

        if (worklogData) {
          this.worklogAccess[moduleName] = worklogData.item
        }
      }
    },
    async fetchDialog(moduleName, opts = {}) {
      const { force, ...params } = opts
      if (moduleName in this.dialogFields && !force) return
      const dialogData = await dialogRulesApi(moduleName, params)
      this.dialogFields[moduleName] = dialogData.items.map((i) => `${i}`)
      this.qualifiedDialogFields[moduleName] = dialogData.ruleInfo
    },
    destroy() {
      this.fields = {}
      this.qualifiedFields = {}
      this.dialogFields = {}
      this.qualifiedDialogFields = {}
      this.worklogAccess = {}
      this.assetManualUpdateRules = {}
    },
  },
})
