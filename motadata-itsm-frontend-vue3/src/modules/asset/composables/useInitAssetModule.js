import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { usePageMethods } from '@state/page/helpers'
import { useCustomRulesMethods } from '@state/custom-rules/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useAssetTypeMethods } from '@state/asset-type'
import { useCiTypeMethods } from '@state/ci-type'
import { useCategoryMethods } from '@state/category/helpers'
import { useDepartmentMethods } from '@state/department/helpers'
import { useLocationMethods } from '@state/location/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { useUserGroupMethods } from '@state/user-group/helpers'
import { useTechnicianMethods } from '@state/technician/helpers'
import { useCompanyMethods } from '@state/company/helpers'
import config from '@/modules/asset/config'
import { useImpactMethods } from '@state/impact/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { useFormMethods } from '@state/form/helpers'

export function useInitAssetModule() {
  const modulesStore = useModulesStore()
  const pageMethods = usePageMethods()
  const customRulesMethods = useCustomRulesMethods()
  const preferenceMethods = usePreferenceMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const categoryMethods = useCategoryMethods()
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()
  const statusMethods = useStatusMethods()
  const userGroupMethods = useUserGroupMethods()
  const technicianMethods = useTechnicianMethods()
  const companyMethods = useCompanyMethods()
  const impactMethods = useImpactMethods()
  const { availableModules } = useLicenseComputed()
  const formMethods = useFormMethods()

  return async function initAssetModule(assetType, setCurrentModule = true, { skipForm } = {}) {
    if (!assetType) return
    // Set current module to asset
    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }
    // Initialize user/tenant preferences, asset types, ci types and page state
    await Promise.all([
      preferenceMethods.initPreference(),
      pageMethods.fetchPage(assetType),
      availableModules.value.includes(Constants.ASSET) &&
        customRulesMethods.fetchCustomRules(Constants.ASSET),
      availableModules.value.includes(Constants.ASSET) && assetTypeMethods.initAssetTypes(),
      availableModules.value.includes(Constants.CMDB) && ciTypeMethods.initCiTypes(),
      availableModules.value.includes(Constants.ASSET) &&
        categoryMethods.fetchCategories(Constants.ASSET),
      departmentMethods.fetchDepartments(),
      impactMethods.fetchImpact(),
      locationMethods.fetchLocation(),

      // Fetch asset form (contains custom fields for column selection)
      !skipForm && formMethods.fetchForm(Constants.ASSET),

      // Shared pickers/data used across Asset forms and listings
      availableModules.value.includes(Constants.ASSET) && statusMethods.fetch(Constants.ASSET),
      availableModules.value.includes(Constants.CMDB) && statusMethods.fetch(Constants.CMDB),
      companyMethods.initCompany(),
      userGroupMethods.initUserGroups(),
      technicianMethods.initTechnicians(),
    ])
    if (assetType === Constants.ASSET_SOFTWARE) {
      await Promise.all([
        availableModules.value.includes(Constants.ASSET) &&
          categoryMethods.fetchCategories(assetType),
      ])
    }
  }
}
