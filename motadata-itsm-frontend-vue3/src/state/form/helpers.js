import Constants from '@constants'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useFormStore } from './formStore'

// Define all form modules (matching Vue 2 pattern)
const formModules = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.PROJECT,
  Constants.ASSET,
  Constants.USER,
  Constants.FEEDBACK,
  Constants.PRODUCT,
  Constants.VENDOR,
  Constants.CONTRACT,
  Constants.PURCHASE,
  Constants.MSP_COMPANY,
  Constants.TASK,
  Constants.SOFTWARE_LICENSE,
  Constants.CMDB,
  Constants.ASSET_MOVEMENT,
]

// Composable for Form computed properties
export const useFormComputed = () => {
  const store = useFormStore()
  const { forms } = storeToRefs(store)

  const computedProps = { forms }

  // Generate dynamic computed properties for each module
  formModules.forEach((moduleName) => {
    computedProps[`${moduleName}Form`] = computed(() => store.getFormByModule(moduleName))
    computedProps[`${moduleName}Loading`] = computed(() => store.isLoading(moduleName))
    computedProps[`${moduleName}AttachmentFields`] = computed(() =>
      store.getAttachmentFields(moduleName)
    )
    computedProps[`${moduleName}HiddenFields`] = computed(() => store.getHiddenFields(moduleName))
    computedProps[`${moduleName}PortalFields`] = (args = {}) =>
      store.getPortalFields(moduleName, args)
    computedProps[`${moduleName}PortalEditableFields`] = (args = {}) =>
      store.getPortalEditableFields(moduleName, args)
    if (moduleName === Constants.ASSET) {
      computedProps[`${moduleName}Fields`] = (args = {}) => store.assetFields(moduleName, args)
      computedProps[`cmdbFields`] = (args = {}) => store.cmdbFields(moduleName, args)
    } else {
      computedProps[`${moduleName}Fields`] = (args = {}) => store.getFields(moduleName, args)
    }
  })

  // Add general utility methods
  computedProps.getPortalFields = (moduleName) => store.getPortalFields(moduleName)

  return computedProps
}

// Composable for Form methods
export const useFormMethods = () => {
  const store = useFormStore()
  return {
    initForm: store.init,
    destroyForm: store.destroy,
    fetchForm: store.fetch,
    getHiddenFields: store.getHiddenFields,
    getFields: store.getFields,
    getFormByModule: store.getFormByModule,
    getPortalFields: store.getPortalFields,
    getPortalEditableFields: store.getPortalEditableFields,
    // Convenience methods for each module type
    fetchRequestForm: (params) => store.fetch(Constants.REQUEST, params),
    fetchProblemForm: (params) => store.fetch(Constants.PROBLEM, params),
    fetchChangeForm: (params) => store.fetch(Constants.CHANGE, params),
    fetchReleaseForm: (params) => store.fetch(Constants.RELEASE, params),
    fetchAssetForm: (params) => store.fetch(Constants.ASSET, params),
    fetchUserForm: (params) => store.fetch(Constants.USER, params),
    fetchFeedbackForm: (params) => store.fetch(Constants.FEEDBACK, params),
    fetchProductForm: (params) => store.fetch(Constants.PRODUCT, params),
    fetchVendorForm: (params) => store.fetch(Constants.VENDOR, params),
    fetchContractForm: (params) => store.fetch(Constants.CONTRACT, params),
    fetchPurchaseForm: (params) => store.fetch(Constants.PURCHASE, params),
    fetchProjectForm: (params) => store.fetch(Constants.PROJECT, params),
    fetchCompanyForm: (params) => store.fetch(Constants.MSP_COMPANY, params),
    fetchTaskForm: (params) => store.fetch(Constants.TASK, params),
    fetchSoftwareLicenseForm: (params) => store.fetch(Constants.SOFTWARE_LICENSE, params),
  }
}
