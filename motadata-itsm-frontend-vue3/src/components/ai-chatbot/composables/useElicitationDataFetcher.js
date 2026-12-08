/**
 * Elicitation Data Fetcher Composable
 * Dynamically fetches required data for AI elicitation fields based on x-propKey and x-module
 * Only fetches the specific data needed for the current elicitation, avoiding unnecessary API calls
 * Checks if data already exists in the store before making API calls
 * @module ai-chatbot/composables/useElicitationDataFetcher
 */

import { ref } from 'vue'
import Constants from '@constants'

// State method helpers (for fetching)
import { useStatusMethods, useStatusComputed } from '@state/status/helpers'
import { usePriorityMethods, usePriorityComputed } from '@state/priority/helpers'
import { useUrgencyMethods, useUrgencyComputed } from '@/state/urgency'
import { useImpactMethods, useImpactComputed } from '@state/impact/helpers'
import { useCategoryMethods, useCategoryComputed } from '@/state/category/helpers'
import { useLocationMethods, useLocationComputed } from '@/state/location'
import { useTechnicianMethods, useTechnicianComputed } from '@/state/technician/helpers'
import { useUserGroupMethods, useUserGroupComputed } from '@/state/user-group'
import { useDepartmentMethods, useDepartmentComputed } from '@/state/department'
import { useSourceMethods, useSourceComputed } from '@/state/source'
import { useAssetTypeMethods, useAssetTypeComputed } from '@/state/asset-type'
import { useCiTypeMethods, useCiTypeComputed } from '@/state/ci-type'
import { useCompanyMethods, useCompanyComputed } from '@/state/company/helpers'
import {
  useBusinessServiceMethods,
  useBusinessServiceComputed,
} from '@state/business-service/helpers'
import { useRiskTypeMethods, useRiskTypeComputed } from '@state/risk-type/helpers'
import { useChangeTypeMethods, useChangeTypeComputed } from '@state/change-type/helpers'
import { useReasonTypeMethods, useReasonTypeComputed } from '@state/reason-type/helpers'

/**
 * Create elicitation data fetcher
 * @returns {Object} Data fetcher with fetchForElicitation method
 */
export function useElicitationDataFetcher() {
  // Initialize method helpers (for fetching)
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()
  const urgencyMethods = useUrgencyMethods()
  const impactMethods = useImpactMethods()
  const categoryMethods = useCategoryMethods()
  const locationMethods = useLocationMethods()
  const technicianMethods = useTechnicianMethods()
  const userGroupMethods = useUserGroupMethods()
  const departmentMethods = useDepartmentMethods()
  const sourceMethods = useSourceMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const companyMethods = useCompanyMethods()
  const businessServiceMethods = useBusinessServiceMethods()
  const riskTypeMethods = useRiskTypeMethods()
  const changeTypeMethods = useChangeTypeMethods()
  const reasonTypeMethods = useReasonTypeMethods()

  // Initialize computed helpers (for checking existing data)
  const statusComputed = useStatusComputed()
  const priorityComputed = usePriorityComputed()
  const urgencyComputed = useUrgencyComputed()
  const impactComputed = useImpactComputed()
  const categoryComputed = useCategoryComputed()
  const locationComputed = useLocationComputed()
  const technicianComputed = useTechnicianComputed()
  const userGroupComputed = useUserGroupComputed()
  const departmentComputed = useDepartmentComputed()
  const sourceComputed = useSourceComputed()
  const assetTypeComputed = useAssetTypeComputed()
  const ciTypeComputed = useCiTypeComputed()
  const companyComputed = useCompanyComputed()
  const businessServiceComputed = useBusinessServiceComputed()
  const riskTypeComputed = useRiskTypeComputed()
  const changeTypeComputed = useChangeTypeComputed()
  const reasonTypeComputed = useReasonTypeComputed()

  const isFetching = ref(false)

  /**
   * Map of propKey (inputType) to fetch configuration
   * Each entry defines:
   * - fetcher: The function to call to fetch data
   * - hasData: Function to check if data already exists using computed helpers
   * - needsModule: Whether the fetcher requires moduleName as parameter
   */
  const fetcherMap = {
    // Module-dependent fetchers
    status: {
      fetcher: (moduleName) => statusMethods.fetch(moduleName),
      hasData: (moduleName) => {
        // Use the dynamic getter for module-based statuses
        const statuses =
          statusComputed.getStatusesByModule?.value?.(moduleName) ||
          statusComputed[`${moduleName}Status`]?.value
        return statuses && statuses.length > 0
      },
      needsModule: true,
    },
    taskStatus: {
      fetcher: () => statusMethods.fetch(Constants.TASK),
      hasData: () => {
        const statuses = statusComputed.taskStatus?.value
        return statuses && statuses.length > 0
      },
      needsModule: false,
    },
    category: {
      fetcher: (moduleName) => categoryMethods.fetchCategories(moduleName),
      hasData: (moduleName) => {
        const categories = categoryComputed.getCategoriesByModule?.value?.(moduleName)
        return categories && categories.length > 0
      },
      needsModule: true,
    },
    department: {
      fetcher: () => departmentMethods.fetchDepartments(),
      hasData: () => {
        const departments = departmentComputed.departments?.value
        return departments && departments.length > 0
      },
      needsModule: false,
    },

    // Module-independent fetchers
    priority: {
      fetcher: () => priorityMethods.fetchPriorities(),
      hasData: () => {
        const priorities = priorityComputed.priorities?.value
        return priorities && priorities.length > 0
      },
      needsModule: false,
    },
    urgency: {
      fetcher: () => urgencyMethods.fetchUrgencies(),
      hasData: () => {
        const urgencies = urgencyComputed.urgencies?.value
        return urgencies && urgencies.length > 0
      },
      needsModule: false,
    },
    impact: {
      fetcher: () => impactMethods.fetchImpact(),
      hasData: () => {
        const impacts = impactComputed.impacts?.value
        return impacts && impacts.length > 0
      },
      needsModule: false,
    },
    location: {
      fetcher: () => locationMethods.fetchLocation(),
      hasData: () => {
        const locations = locationComputed.locations?.value
        return locations && locations.length > 0
      },
      needsModule: false,
    },
    technician: {
      fetcher: () => technicianMethods.initTechnicians(),
      hasData: () => {
        const users = technicianComputed.users?.value
        return users && users.length > 0
      },
      needsModule: false,
    },
    technicianGroup: {
      fetcher: () => userGroupMethods.initUserGroups(),
      hasData: () => {
        const groups = userGroupComputed.userGroups?.value
        return groups && groups.length > 0
      },
      needsModule: false,
    },
    technician_group: {
      fetcher: () => userGroupMethods.initUserGroups(),
      hasData: () => {
        const groups = userGroupComputed.userGroups?.value
        return groups && groups.length > 0
      },
      needsModule: false,
    },
    source: {
      fetcher: () => sourceMethods.fetchSource(),
      hasData: () => {
        const sources = sourceComputed.sources?.value
        return sources && sources.length > 0
      },
      needsModule: false,
    },
    assetType: {
      fetcher: () => assetTypeMethods.initAssetTypes(),
      hasData: () => {
        const types = assetTypeComputed.assetTypes?.value
        return types && types.length > 0
      },
      needsModule: false,
    },
    ciType: {
      fetcher: () => ciTypeMethods.initCiTypes(),
      hasData: () => {
        const types = ciTypeComputed.ciTypes?.value
        return types && types.length > 0
      },
      needsModule: false,
    },
    company: {
      fetcher: () => companyMethods.initCompany(),
      hasData: () => {
        const companies = companyComputed.companies?.value
        return companies && companies.length > 0
      },
      needsModule: false,
    },
    businessService: {
      fetcher: () => businessServiceMethods.fetchBusinessServices(),
      hasData: () => {
        const services = businessServiceComputed.businessServices?.value
        return services && services.length > 0
      },
      needsModule: false,
    },
    riskType: {
      fetcher: () => riskTypeMethods.fetchRiskTypes(),
      hasData: () => {
        const types = riskTypeComputed.riskTypes?.value
        return types && types.length > 0
      },
      needsModule: false,
    },
    changeType: {
      fetcher: () => changeTypeMethods.fetchChangeTypes(),
      hasData: () => {
        const types = changeTypeComputed.changeTypes?.value
        return types && types.length > 0
      },
      needsModule: false,
    },
    reasonType: {
      fetcher: () => reasonTypeMethods.fetchReasonTypes(),
      hasData: () => {
        const types = reasonTypeComputed.reasonTypes?.value
        return types && types.length > 0
      },
      needsModule: false,
    },
  }

  /**
   * Map x-module values to Constants values
   */
  const moduleNameMap = {
    request: Constants.REQUEST,
    problem: Constants.PROBLEM,
    change: Constants.CHANGE,
    release: Constants.RELEASE,
    task: Constants.TASK,
    asset: Constants.ASSET,
    cmdb: Constants.CMDB,
    purchase: Constants.PURCHASE,
    contract: Constants.CONTRACT,
    project: Constants.PROJECT,
    asset_hardware: Constants.ASSET_HARDWARE,
    asset_software: Constants.ASSET_SOFTWARE,
    asset_non_it: Constants.ASSET_NON_IT,
    asset_consumable: Constants.ASSET_CONSUMABLE,
    asset_movement: Constants.ASSET_MOVEMENT,
  }

  /**
   * Normalize module name to Constants value
   */
  function normalizeModuleName(xModule) {
    if (!xModule) return null
    const lower = xModule.toLowerCase()
    return moduleNameMap[lower] || xModule
  }

  /**
   * Fetch data for an elicitation field
   * Checks if data already exists in the store before fetching
   */
  async function fetchForElicitation(xPropKey, xModule = null) {
    if (!xPropKey) {
      return false
    }

    const config = fetcherMap[xPropKey]
    if (!config) {
      return false
    }

    const moduleName = normalizeModuleName(xModule)

    // Check if data already exists using computed helpers
    const dataExists = config.needsModule ? config.hasData(moduleName) : config.hasData()
  
    if (dataExists) {
      return true
    }

    try {
      isFetching.value = true

      if (config.needsModule) {
        if (!moduleName) {
          return false
        }
        await config.fetcher(moduleName)
      } else {
        await config.fetcher()
      }

      return true
    } catch {
      return false
    } finally {
      isFetching.value = false
    }
  }

  /**
   * Fetch data for all fields in an elicitation schema
   */
  async function fetchForSchema(schema) {
    if (!schema?.properties) return

    const fetchPromises = []

    for (const [, field] of Object.entries(schema.properties)) {
      const xPropKey = field['x-propKey']
      const xModule = field['x-module']

      if (xPropKey) {
        fetchPromises.push(fetchForElicitation(xPropKey, xModule))
      }
    }

    await Promise.all(fetchPromises)
  }

  return {
    fetchForElicitation,
    fetchForSchema,
    isFetching,
  }
}
