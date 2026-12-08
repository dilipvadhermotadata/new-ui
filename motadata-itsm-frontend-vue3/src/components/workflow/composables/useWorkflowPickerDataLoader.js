/**
 * Workflow Picker Data Loader
 * Dynamically fetches Pinia store data needed by workflow pickers (status, priority, etc.)
 * Reuses the pattern from useElicitationDataFetcher.
 */

import { ref } from 'vue'
import Constants from '@constants'
import { errorNotification } from '@motadata/ui'
import { getRootTranslator } from '@utils/get-module-translator'

import { useStatusMethods } from '@state/status/helpers'
import { usePriorityMethods } from '@state/priority/helpers'
import { useUrgencyMethods } from '@/state/urgency'
import { useImpactMethods } from '@state/impact/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { useLocationMethods } from '@/state/location'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useUserGroupMethods } from '@/state/user-group'
import { useDepartmentMethods } from '@/state/department'
import { useSourceMethods } from '@/state/source'
import { useAssetTypeMethods } from '@/state/asset-type'
import { useCiTypeMethods } from '@/state/ci-type'
import { useCompanyMethods } from '@/state/company/helpers'
import { useBusinessServiceMethods } from '@state/business-service/helpers'
import { useRiskTypeMethods } from '@state/risk-type/helpers'
import { useChangeTypeMethods } from '@state/change-type/helpers'
import { useReasonTypeMethods } from '@state/reason-type/helpers'
import { useTaskMethods } from '@/state/task/helpers'
// Asset sub-types fetch their store data under the parent 'asset' module.
import { resolveParentModule } from '../helpers/asset-modules'

export function useWorkflowPickerDataLoader() {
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
  const taskMethods = useTaskMethods()

  const isFetching = ref(false)
  const __rootT = getRootTranslator()

  const pendingFetches = new Set()

  const fetcherMap = {
    status: {
      fetcher: (moduleName) => statusMethods.fetch(moduleName),
      needsModule: true,
    },
    taskStatus: {
      fetcher: () => statusMethods.fetch(Constants.TASK),
      needsModule: false,
    },
    category: {
      fetcher: (moduleName) => categoryMethods.fetchCategories(moduleName),
      needsModule: true,
    },
    swCategory: {
      fetcher: () => categoryMethods.fetchCategories(Constants.ASSET_SOFTWARE),
      needsModule: false,
    },
    department: {
      fetcher: (moduleName) => departmentMethods.fetchDepartments(moduleName),
      needsModule: true,
    },
    priority: {
      fetcher: () => priorityMethods.fetchPriorities(),
      needsModule: false,
    },
    urgency: {
      fetcher: () => urgencyMethods.fetchUrgencies(),
      needsModule: false,
    },
    impact: {
      fetcher: () => impactMethods.fetchImpact(),
      needsModule: false,
    },
    location: {
      fetcher: () => locationMethods.fetchLocation(),
      needsModule: false,
    },
    technician: {
      fetcher: () => technicianMethods.initTechnicians(),
      needsModule: false,
    },
    change_implementor: {
      fetcher: () => technicianMethods.initTechnicians(),
      needsModule: false,
    },
    change_manager: {
      fetcher: () => technicianMethods.initTechnicians(),
      needsModule: false,
    },
    change_reviewer: {
      fetcher: () => technicianMethods.initTechnicians(),
      needsModule: false,
    },
    technicianGroup: {
      fetcher: () => userGroupMethods.initUserGroups(),
      needsModule: false,
    },
    technician_group: {
      fetcher: () => userGroupMethods.initUserGroups(),
      needsModule: false,
    },
    requesterGroup: {
      fetcher: () => userGroupMethods.initUserGroups(),
      needsModule: false,
    },
    requester_group: {
      fetcher: () => userGroupMethods.initUserGroups(),
      needsModule: false,
    },
    source: {
      fetcher: () => sourceMethods.fetchSource(),
      needsModule: false,
    },
    assetType: {
      fetcher: () => assetTypeMethods.initAssetTypes(),
      needsModule: false,
    },
    ciType: {
      fetcher: () => ciTypeMethods.initCiTypes(),
      needsModule: false,
    },
    company: {
      fetcher: () => companyMethods.initCompany(),
      needsModule: false,
    },
    businessService: {
      fetcher: () => businessServiceMethods.fetchBusinessServices(),
      needsModule: false,
    },
    riskType: {
      fetcher: () => riskTypeMethods.fetchRiskTypes(),
      needsModule: false,
    },
    changeType: {
      fetcher: () => changeTypeMethods.fetchChangeTypes(),
      needsModule: false,
    },
    reasonType: {
      fetcher: () => reasonTypeMethods.fetchReasonTypes(),
      needsModule: false,
    },
    taskType: {
      fetcher: () => taskMethods.fetchTaskType(),
      needsModule: false,
    },
  }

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

  function normalizeModuleName(moduleName) {
    if (!moduleName) return null
    const lower = moduleName.toLowerCase()
    return moduleNameMap[lower] || moduleName
  }

  /**
   * Fetch store data for a list of inputTypes.
   * @param {string[]} inputTypes - Array of inputType strings (e.g., ['status', 'priority'])
   * @param {string} moduleName - The workflow module name (e.g., 'request')
   */
  async function ensurePickerData(inputTypes, moduleName) {
    if (!inputTypes || inputTypes.length === 0) return

    const normalizedModule = normalizeModuleName(moduleName)
    // For asset sub-types (asset_hardware, etc.), resolve to parent 'asset' module
    // so that module-dependent fetchers (status, category) call the right API
    const fetchModule = resolveParentModule(normalizedModule)
    const fetchPromises = []
    let anyFailed = false

    for (const inputType of inputTypes) {
      const config = fetcherMap[inputType]
      if (!config) continue

      // Skip if this fetcher doesn't support the current module
      if (config.supportedModules && fetchModule && !config.supportedModules.includes(fetchModule))
        continue

      const fetchKey = config.needsModule ? `${inputType}:${fetchModule}` : inputType

      if (pendingFetches.has(fetchKey)) continue

      pendingFetches.add(fetchKey)

      const promise = (config.needsModule ? config.fetcher(fetchModule) : config.fetcher())
        .catch(() => {
          // the batch must not reject as a whole, but a failed prefetch means an
          // empty picker later -- surface it once per batch instead of never
          anyFailed = true
        })
        .finally(() => {
          pendingFetches.delete(fetchKey)
        })

      fetchPromises.push(promise)
    }

    if (fetchPromises.length > 0) {
      isFetching.value = true
      await Promise.all(fetchPromises)
      isFetching.value = false
      if (anyFailed) {
        errorNotification({
          message: __rootT('error'),
          description: __rootT('error_loading_message'),
        })
      }
    }
  }

  /**
   * Extract unique inputTypes from action objects and fetch their store data.
   * @param {Array} actions - Array of action objects from getSupportedActionsDataApi
   * @param {string} moduleName - The workflow module name
   */
  async function ensurePickerDataForActions(actions, moduleName) {
    if (!actions || !Array.isArray(actions)) return

    const inputTypes = [
      ...new Set(
        actions
          .map((a) => a.inputType)
          .filter(
            (t) => t && t !== 'dropdown' && t !== 'text' && t !== 'textarea' && t !== 'number'
          )
      ),
    ]

    await ensurePickerData(inputTypes, moduleName)
  }

  return {
    ensurePickerData,
    ensurePickerDataForActions,
    isFetching,
  }
}
