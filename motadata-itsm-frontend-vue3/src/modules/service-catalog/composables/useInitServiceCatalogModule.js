import Constants from '@/constants'
import { useStatusMethods } from '@/state/status/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useImpactMethods } from '@/state/impact/helpers'
import { useDepartmentMethods } from '@/state/department/helpers'
import { useUrgencyMethods } from '@/state/urgency/helpers'
import { useLocationMethods } from '@/state/location/helpers'
import { useUserGroupMethods } from '@/state/user-group'
import { useAssetTypeMethods } from '@/state/asset-type'
import { useCiTypeMethods } from '@/state/ci-type'
import { useCompanyMethods } from '@/state/company/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useCurrencyMethods } from '@/state/currency'
import config from '@/modules/service-catalog/config'

export function useInitServiceCatalogModule() {
  const statusMethods = useStatusMethods()
  const categoryMethods = useCategoryMethods()
  const priorityMethods = usePriorityMethods()
  const impactMethods = useImpactMethods()
  const departmentMethods = useDepartmentMethods()
  const urgencyMethods = useUrgencyMethods()
  const locationMethods = useLocationMethods()
  const userGroupMethods = useUserGroupMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const companyMethods = useCompanyMethods()
  const modulesStore = useModulesStore()
  const technicianMethods = useTechnicianMethods()
  const currencyMethods = useCurrencyMethods()

  return async function initServiceCatalogModule(moduleName) {
    if (!moduleName) return

    modulesStore.setCurrentModule(config.routeNamePrefix)

    await Promise.all([
      statusMethods.fetch(Constants.REQUEST),
      categoryMethods.fetchCategories(Constants.REQUEST),
      categoryMethods.fetchCategories(Constants.SERVICE_CATALOG),
      priorityMethods.fetchPriorities(),
      impactMethods.fetchImpact(),
      urgencyMethods.fetchUrgencies(),
      departmentMethods.fetchDepartments(),
      locationMethods.fetchLocation(),
      userGroupMethods.fetchTechnicianGroups(),
      userGroupMethods.fetchRequesterGroups(),
      assetTypeMethods.fetchAssetTypes(),
      ciTypeMethods.fetchCiTypes(),
      companyMethods.fetchCompany(),
      technicianMethods.initTechnicians(),
      currencyMethods.fetchCurrency(),
    ])
  }
}
