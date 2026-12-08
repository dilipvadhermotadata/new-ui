import { storeToRefs } from 'pinia'
import { useCustomRulesStore } from './customRulesStore'

export const useCustomRulesComputed = () => {
  const store = useCustomRulesStore()
  const {
    fields,
    qualifiedFields,
    dialogFields,
    qualifiedDialogFields,
    worklogAccess,
    assetManualUpdateRules,
    asset_hardwareAskForApproval,
    asset_non_itAskForApproval,
  } = storeToRefs(store)

  return {
    fields,
    qualifiedFields,
    dialogFields,
    qualifiedDialogFields,
    worklogAccess,
    assetManualUpdateRules,
    getFields: store.getFields,
    getQualifiedFields: store.getQualifiedFields,
    fieldRequiresNote: store.fieldRequiresNote,
    getDialogFields: store.getDialogFields,
    getQualifiedDialogFields: store.getQualifiedDialogFields,
    fieldDialog: store.fieldDialog,
    getWorklogAccess: store.getWorklogAccess,
    // Underscore-based naming matching module names (for dynamic key access like Vue2)
    // Usage: customRulesComputed[`${moduleName}AskForApproval`].value
    asset_hardwareAskForApproval,
    asset_non_itAskForApproval,
  }
}

export const useCustomRulesMethods = () => {
  const store = useCustomRulesStore()
  return {
    fetchCustomRules: store.fetch,
    fetchDialogRules: store.fetchDialog,
    destroyCustomRules: store.destroy,
  }
}

export { useCustomRulesStore }
