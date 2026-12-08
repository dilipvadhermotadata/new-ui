import Constants from '@constants'
import { useUserGroupMethods } from '@/state/user-group'
import { useAssetTypeMethods } from '@state/asset-type'
import { useCiTypeMethods } from '@state/ci-type'
import { useStatusMethods } from '@state/status/helpers'
import { useCategoryMethods } from '@state/category/helpers'
import { usePriorityMethods } from '@state/priority/helpers'
import { useUrgencyMethods } from '@state/urgency'
import { useImpactMethods } from '@state/impact/helpers'
import { useLocationMethods } from '@state/location'
import { useSourceMethods } from '@state/source'
import { useDepartmentMethods } from '@state/department'
import { useTechnicianMethods } from '@state/technician/helpers'
import { useCompanyMethods } from '@state/company/helpers'
import { useRiskTypeMethods } from '@state/risk-type/helpers'
import { useChangeTypeMethods } from '@state/change-type/helpers'
import { useReasonTypeMethods } from '@state/reason-type/helpers'
import { useReleaseRiskTypeMethods } from '@state/release-risk-type/helpers'
import { useReleaseTypeMethods } from '@state/release-type/helpers'
import { useReleaseReasonTypeMethods } from '@state/release-reason-type/helpers'
import { useBusinessServiceMethods } from '@state/business-service/helpers'
import { useModulesStore } from '@state/modulesStore'
import {
  getModuleType,
  isTicketModule,
  isAssetModule,
  isServiceModule,
} from '../modules/reports/helpers/module-initializers'
import config from '../modules/reports/config'

export function useInitConditionGroup() {
  const modulesStore = useModulesStore()
  const userGroupMethods = useUserGroupMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const statusMethods = useStatusMethods()
  const categoryMethods = useCategoryMethods()
  const priorityMethods = usePriorityMethods()
  const urgencyMethods = useUrgencyMethods()
  const impactMethods = useImpactMethods()
  const locationMethods = useLocationMethods()
  const sourceMethods = useSourceMethods()
  const departmentMethods = useDepartmentMethods()
  const technicianMethods = useTechnicianMethods()
  const companyMethods = useCompanyMethods()
  const riskTypeMethods = useRiskTypeMethods()
  const changeTypeMethods = useChangeTypeMethods()
  const reasonTypeMethods = useReasonTypeMethods()
  const releaseRiskTypeMethods = useReleaseRiskTypeMethods()
  const releaseTypeMethods = useReleaseTypeMethods()
  const releaseReasonTypeMethods = useReleaseReasonTypeMethods()
  const businessServiceMethods = useBusinessServiceMethods()

  return async function initConditionGroup(moduleName, setCurrentModule = true) {
    if (!moduleName) return

    // Set current module for translation keys
    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }

    const moduleType = getModuleType(moduleName)
    console.log(`Initializing report module data for: ${moduleName} (${moduleType})`)

    // Common data needed for all reports
    const commonPromises = [
      userGroupMethods.initUserGroups(),
      assetTypeMethods.initAssetTypes(),
      ciTypeMethods.initCiTypes(),
      technicianMethods.initTechnicians(),
      companyMethods.initCompany(),
      locationMethods.fetchLocation(),
      departmentMethods.fetchDepartments(),
    ]

    // Module-specific data fetches
    if (isTicketModule(moduleName)) {
      // Ticket modules need: status, category, priority, urgency, impact, source
      commonPromises.push(
        statusMethods.fetch(moduleName),
        categoryMethods.fetchCategories(moduleName),
        priorityMethods.fetchPriorities(),
        urgencyMethods.fetchUrgencies(),
        impactMethods.fetchImpact(),
        sourceMethods.fetchSource()
      )

      // Module-specific extras
      if (moduleName === Constants.PROBLEM) {
        commonPromises.push(businessServiceMethods.fetchBusinessServices())
      }
      if (moduleName === Constants.CHANGE) {
        commonPromises.push(
          riskTypeMethods.fetchRiskTypes(),
          changeTypeMethods.fetchChangeTypes(),
          reasonTypeMethods.fetchReasonTypes()
        )
      }
      if (moduleName === Constants.RELEASE) {
        commonPromises.push(
          releaseRiskTypeMethods.fetchReleaseRiskTypes(),
          releaseTypeMethods.fetchReleaseTypes(),
          releaseReasonTypeMethods.fetchReleaseReasonTypes()
        )
      }
    } else if (isAssetModule(moduleName)) {
      // Asset modules need: status, category, impact
      commonPromises.push(
        statusMethods.fetch(Constants.ASSET),
        statusMethods.fetch(Constants.CMDB),
        categoryMethods.fetchCategories(Constants.ASSET),
        impactMethods.fetchImpact()
      )
    } else if (moduleName === Constants.CMDB) {
      commonPromises.push(statusMethods.fetch(Constants.CMDB))
    } else if (isServiceModule(moduleName)) {
      // Service Catalog reuses the Request module's status (see FlotoStatusPicker's
      // service_catalog -> request mapping). Without this, a Status condition on a
      // Service Catalog report can't resolve its values after a hard refresh.
      commonPromises.push(statusMethods.fetch(Constants.REQUEST))
    }

    await Promise.all(commonPromises)
  }
}
