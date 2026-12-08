import { useStatusMethods } from '@/state/status/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { useImpactMethods } from '@/state/impact/helpers'
import { useDepartmentMethods } from '@/state/department/helpers'
import { useLocationMethods } from '@/state/location/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useCompanyMethods } from '@/state/company/helpers'
import { useAssetTypeMethods } from '@/state/asset-type'
import { useCiTypeMethods } from '@/state/ci-type'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useUrgencyMethods } from '@/state/urgency/helpers'
import { useFormMethods } from '@/state/form/helpers'
import Constants from '@constants'

export function useInitFormStores() {
  const statusMethods = useStatusMethods()
  const categoryMethods = useCategoryMethods()
  const impactMethods = useImpactMethods()
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()
  const technicianMethods = useTechnicianMethods()
  const userGroupMethods = useUserGroupMethods()
  const companyMethods = useCompanyMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const priorityMethods = usePriorityMethods()
  const urgencyMethods = useUrgencyMethods()
  const formMethods = useFormMethods()
  /**
   * Initialize all common form stores for a specific module
   * @param {string} moduleName - Module name (e.g., Constants.ASSET, Constants.REQUEST)
   * @returns {Promise<void>}
   */
  return async function initFormStores(moduleName) {
    if (!moduleName) {
      console.warn('[useInitFormStores] No moduleName provided')
      return
    }

    const promises = []

    // Always initialize common pickers that are used across all forms
    await promises.push(
      departmentMethods.fetchDepartments(),
      locationMethods.fetchLocation(),
      technicianMethods.initTechnicians(),
      userGroupMethods.initUserGroups(),
      companyMethods.initCompany(),
      impactMethods.fetchImpact(),
      formMethods.fetchForm(moduleName)
    )

    promises.push(statusMethods.fetch(moduleName))
    // Task has no category hierarchy — server rejects /task/category with 400
    if (moduleName !== Constants.TASK) {
      promises.push(categoryMethods.fetchCategories(moduleName))
    }

    // Module-specific additional stores
    if (
      moduleName === Constants.ASSET ||
      moduleName === Constants.ASSET_HARDWARE ||
      moduleName === Constants.ASSET_SOFTWARE ||
      moduleName === Constants.ASSET_NON_IT ||
      moduleName === Constants.ASSET_CONSUMABLE ||
      moduleName === Constants.CMDB
    ) {
      promises.push(assetTypeMethods.initAssetTypes(), ciTypeMethods.initCiTypes())
      // Also load CMDB statuses/categories for Asset module
      if (moduleName !== Constants.CMDB) {
        promises.push(statusMethods.fetch(Constants.CMDB))
      }
    }

    // Ticket modules need priority and urgency
    if (
      moduleName === Constants.REQUEST ||
      moduleName === Constants.PROBLEM ||
      moduleName === Constants.CHANGE ||
      moduleName === Constants.TASK
    ) {
      promises.push(priorityMethods.fetchPriorities(), urgencyMethods.fetchUrgencies())
    }

    await Promise.all(promises)
  }
}
