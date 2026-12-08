import Constants from '@/constants'
import { usePageMethods } from '@state/page/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { usePriorityMethods } from '@state/priority/helpers'
import { useImpactMethods } from '@state/impact/helpers'
import { useCustomRulesMethods } from '@state/custom-rules/helpers'
import { useBusinessServiceMethods } from '@state/business-service/helpers'
import { useRiskTypeMethods } from '@state/risk-type/helpers'
import { useChangeTypeMethods } from '@state/change-type/helpers'
import { useReasonTypeMethods } from '@state/reason-type/helpers'
import { useReleaseRiskTypeMethods } from '@state/release-risk-type/helpers'
import { useReleaseTypeMethods } from '@state/release-type/helpers'
import { useReleaseReasonTypeMethods } from '@state/release-reason-type/helpers'
import { useFieldMappingMethods } from '@state/field-mapping/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useUrgencyMethods } from '@/state/urgency'
import { useLocationMethods } from '@/state/location'
import { useSourceMethods } from '@/state/source'
import { useUserGroupMethods } from '@/state/user-group'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useAssetTypeMethods } from '@/state/asset-type'
import { useCiTypeMethods } from '@/state/ci-type'
import { useCompanyMethods } from '@/state/company/helpers'
import config from '@/modules/ticket/config'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useTaskMethods } from '@/state/task'
import { useCurrencyMethods } from '@/state/currency'
import { useDepartmentMethods } from '@/state/department'
import { useLicenseComputed } from '@state/license/helpers'
import { isPortalLogin } from '@utils/auth'

export function useInitTicketModule() {
  // Use helper methods instead of direct store access
  const pageMethods = usePageMethods()
  const statusMethods = useStatusMethods()
  const categoryMethods = useCategoryMethods()
  const priorityMethods = usePriorityMethods()
  const impactMethods = useImpactMethods()
  // Use helper methods for all store operations
  const customRulesMethods = useCustomRulesMethods()
  const businessServiceMethods = useBusinessServiceMethods()
  const riskTypeMethods = useRiskTypeMethods()
  const changeTypeMethods = useChangeTypeMethods()
  const reasonTypeMethods = useReasonTypeMethods()
  const releaseRiskTypeMethods = useReleaseRiskTypeMethods()
  const releaseTypeMethods = useReleaseTypeMethods()
  const releaseReasonTypeMethods = useReleaseReasonTypeMethods()
  const fieldMappingMethods = useFieldMappingMethods()
  const preferenceMethods = usePreferenceMethods()
  const urgencyMethods = useUrgencyMethods()
  const locationMethods = useLocationMethods()
  const sourceMethods = useSourceMethods()
  const userGroupMethods = useUserGroupMethods()
  const technicianMethods = useTechnicianMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const companyMethods = useCompanyMethods()
  // Only modulesStore doesn't have a helper yet
  const modulesStore = useModulesStore()
  const { canViewTask } = useTaskPermissions()
  const taskMethods = useTaskMethods()
  const currencyMethods = useCurrencyMethods()
  const departmentMethods = useDepartmentMethods()
  const { availableModules } = useLicenseComputed()

  return async function initTicketModule(
    moduleName,
    setCurrentModule = true,
    { skipAssetLookups = false } = {}
  ) {
    const isPortal = isPortalLogin()
    if (!moduleName) return

    const withAsset = !skipAssetLookups && availableModules.value.includes(Constants.ASSET)
    const withCmdb = !skipAssetLookups && availableModules.value.includes(Constants.CMDB)

    // The moduleName here is the ticket type (request, problem, change, etc.)
    // but the actual module name is 'ticket'
    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }

    if (moduleName == Constants.REQUEST) {
      await Promise.all([
        fieldMappingMethods.fetchFieldMapping(Constants.REQUEST),
        availableModules.value.includes(Constants.SERVICE_CATALOG) &&
          customRulesMethods.fetchCustomRules(Constants.SERVICE_CATALOG),
        sourceMethods.fetchSource(),
        availableModules.value.includes(Constants.SERVICE_CATALOG) &&
          categoryMethods.fetchCategories(Constants.SERVICE_CATALOG),
      ])
    }

    if (moduleName === Constants.PROBLEM) {
      await businessServiceMethods.fetchBusinessServices()
    }

    if (moduleName === Constants.CHANGE) {
      await Promise.all([
        riskTypeMethods.fetchRiskTypes(),
        changeTypeMethods.fetchChangeTypes(),
        reasonTypeMethods.fetchReasonTypes(),
      ])
    }

    if (moduleName === Constants.RELEASE) {
      await Promise.all([
        releaseRiskTypeMethods.fetchReleaseRiskTypes(),
        releaseTypeMethods.fetchReleaseTypes(),
        releaseReasonTypeMethods.fetchReleaseReasonTypes(),
      ])
    }

    if (canViewTask(moduleName)) {
      await Promise.all([statusMethods.fetch(Constants.TASK), taskMethods.initTaskType()])
    }

    // Use helper methods for core operations
    await Promise.all([
      !isPortal && pageMethods.fetchPage(moduleName),
      // Initialize preferences in one call (internally fetches both)
      preferenceMethods.initPreference(),
      // Ticket module status/category
      statusMethods.fetch(moduleName),
      statusMethods.fetch(Constants.PURCHASE),
      categoryMethods.fetchCategories(moduleName),
      // Also ensure Asset module data is available for embedded asset pickers
      withAsset && statusMethods.fetch(Constants.ASSET),
      withCmdb && statusMethods.fetch(Constants.CMDB),

      withAsset && categoryMethods.fetchCategories(Constants.ASSET),

      companyMethods.initCompany(),

      priorityMethods.fetchPriorities(),
      urgencyMethods.fetchUrgencies(),
      impactMethods.fetchImpact(),
      locationMethods.fetchLocation(),
      customRulesMethods.fetchCustomRules(moduleName),
      userGroupMethods.initUserGroups(),
      technicianMethods.initTechnicians(),
      withAsset && assetTypeMethods.initAssetTypes(),
      withAsset && ciTypeMethods.initCiTypes(),
      currencyMethods.fetchCurrency(),
      departmentMethods.fetchDepartments(),
    ])
  }
}
