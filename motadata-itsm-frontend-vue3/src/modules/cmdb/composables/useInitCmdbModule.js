import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { usePageMethods } from '@state/page/helpers'
import { useCustomRulesMethods } from '@state/custom-rules/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useCiTypeMethods } from '@state/ci-type'
import { useCategoryMethods } from '@state/category/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { useCompanyMethods } from '@state/company/helpers'
import { useUserGroupMethods } from '@state/user-group/helpers'
import { useTechnicianMethods } from '@state/technician/helpers'
import { useDepartmentMethods } from '@state/department/helpers'
import { useLocationMethods } from '@state/location/helpers'
import { useImpactMethods } from '@state/impact/helpers'
import { useFormMethods } from '@state/form/helpers'

import config from '@/modules/cmdb/config'

export function useInitCmdbModule() {
  const modulesStore = useModulesStore()
  const pageMethods = usePageMethods()
  const customRulesMethods = useCustomRulesMethods()
  const preferenceMethods = usePreferenceMethods()
  const ciTypeMethods = useCiTypeMethods()
  const categoryMethods = useCategoryMethods()
  const statusMethods = useStatusMethods()
  const companyMethods = useCompanyMethods()
  const userGroupMethods = useUserGroupMethods()
  const technicianMethods = useTechnicianMethods()
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()
  const impactMethods = useImpactMethods()
  const formMethods = useFormMethods()

  return async function initCmdbModule(setCurrentModule = true, { skipForm } = {}) {
    // Set current module to cmdb
    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }

    await Promise.all([
      // Preferences and page state
      preferenceMethods.initPreference(),
      pageMethods.fetchPage(Constants.CMDB),
      customRulesMethods.fetchCustomRules(Constants.ASSET),

      // CMDB specific data
      ciTypeMethods.initCiTypes(),
      categoryMethods.fetchCategories(Constants.ASSET),
      statusMethods.fetch(Constants.CMDB),

      // Fetch asset form (contains custom fields for column selection)
      !skipForm && formMethods.fetchForm(Constants.ASSET),

      // Shared/common lookups used across views
      companyMethods.initCompany(),
      userGroupMethods.initUserGroups(),
      technicianMethods.initTechnicians(),
      departmentMethods.fetchDepartments(),
      locationMethods.fetchLocation(),
      impactMethods.fetchImpact(),
    ])
  }
}
