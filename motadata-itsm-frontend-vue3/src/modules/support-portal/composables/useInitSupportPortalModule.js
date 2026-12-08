import Constants from '@/constants'
// import { usePageMethods } from '@/state/page/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { useUrgencyMethods } from '@/state/urgency'
import { useImpactMethods } from '@/state/impact'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useLocationMethods } from '@/state/location'
import { useSourceMethods } from '@/state/source'
import { useDepartmentMethods } from '@/state/department'
import { useCategoryMethods } from '@/state/category/helpers'
import { useUserGroupMethods } from '@/state/user-group'
import { useFormMethods } from '@/state/form'
import { useTimezoneMethods } from '@/state/timezone'
import { useCurrencyMethods } from '@/state/currency'
import { useUserSecurityConfigMethods } from '@/state/user-security-config'

import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import { useBusinessServiceMethods } from '@/state/business-service/helpers'
import { useRiskTypeMethods } from '@/state/risk-type/helpers'
import { useChangeTypeMethods } from '@/state/change-type/helpers'
import { useReasonTypeMethods } from '@/state/reason-type/helpers'
import { useReleaseRiskTypeMethods } from '@/state/release-risk-type/helpers'
import { useReleaseTypeMethods } from '@/state/release-type/helpers'
import { useReleaseReasonTypeMethods } from '@/state/release-reason-type/helpers'
import { useFieldMappingMethods } from '@/state/field-mapping/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useAssetTypeMethods } from '@/state/asset-type'
import { useCiTypeMethods } from '@/state/ci-type'
import { useTechnicianMethods } from '@/state/technician'

import { isLoggedIn } from '@/utils/auth'
import { useLicenseComputed } from '@/state/license/helpers'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import { useProjectRiskTypeMethods } from '@/state/project-risk-type/helpers'
import { useProjectTypeMethods } from '@/state/project-type/helpers'

export function useInitSupportPortalModule() {
  const statusMethods = useStatusMethods()
  const urgencyMethods = useUrgencyMethods()
  const impactMethods = useImpactMethods()
  const priorityMethods = usePriorityMethods()
  const locationMethods = useLocationMethods()
  const sourceMethods = useSourceMethods()
  const departmentMethods = useDepartmentMethods()
  const categoryMethods = useCategoryMethods()
  const userGroupMethods = useUserGroupMethods()
  const formMethods = useFormMethods()
  const timezoneMethods = useTimezoneMethods()
  const currencyMethods = useCurrencyMethods()
  const userSecurityConfigMethods = useUserSecurityConfigMethods()

  const customRulesMethods = useCustomRulesMethods()
  const riskTypeMethods = useRiskTypeMethods()
  const changeTypeMethods = useChangeTypeMethods()
  const reasonTypeMethods = useReasonTypeMethods()
  const preferenceMethods = usePreferenceMethods()
  const assetTypeMethods = useAssetTypeMethods()
  const ciTypeMethods = useCiTypeMethods()
  const technicianMethods = useTechnicianMethods()
  const projectRiskTypeMethods = useProjectRiskTypeMethods()
  const projectTypeMethods = useProjectTypeMethods()
  // Only modulesStore doesn't have a helper yet
  const modulesStore = useModulesStore()
  const licenseComputed = useLicenseComputed()
  const {
    allowRequesterToAccessServiceRequest,
    allowGuestToCreateIncident,
    allowGuestToRequestForService,
    allowReqToAccessMyChanges,
    allowReqToAccessMyAsset,
    allowToLinkAsset,
  } = useSupportPortalConfigComputed()
  const canAccessServiceCatalog = () =>
    allowRequesterToAccessServiceRequest.value || allowGuestToRequestForService.value

  // Core: the minimal set the landing/home pages actually read (request status,
  // request + service-catalog categories, request form, the common lookups). Awaited
  // so `storeLoading` only blocks on these, not on the full ~35-call init.
  async function initSupportPortalCore() {
    await Promise.all([
      statusMethods.fetch(Constants.REQUEST),
      urgencyMethods.fetchUrgencies(),
      impactMethods.fetchImpact(),
      priorityMethods.fetchPriorities(),
      categoryMethods.fetchCategories(Constants.REQUEST),
      ...(canAccessServiceCatalog()
        ? [categoryMethods.fetchCategories(Constants.SERVICE_CATALOG)]
        : []),
      ...(isLoggedIn() || allowGuestToCreateIncident.value
        ? [formMethods.fetchForm(Constants.REQUEST)]
        : []),
      timezoneMethods.fetchTimezone(),
      currencyMethods.fetchCurrency(),
      userSecurityConfigMethods.fetchUserSecurityConfigs(),
    ])
  }

  // Secondary: data needed by list/detail and other-module views, not the landing
  // page. Each store self-caches, so a later view re-requesting these is a no-op —
  // safe to fetch in the background without blocking first paint.
  function initSupportPortalSecondary() {
    const calls = [
      locationMethods.fetchLocation(),
      sourceMethods.fetchSource(),
      departmentMethods.fetchDepartments(),
      userGroupMethods.fetchTechnicianGroups(),
      userGroupMethods.fetchRequesterGroups(),
      formMethods.fetchForm(Constants.FEEDBACK),
    ]

    if (isLoggedIn()) {
      calls.push(
        technicianMethods.fetchTechnicians(),
        statusMethods.fetch(Constants.PROBLEM),
        statusMethods.fetch(Constants.CHANGE),
        statusMethods.fetch(Constants.RELEASE),
        statusMethods.fetch(Constants.ASSET),
        statusMethods.fetch(Constants.CMDB),
        statusMethods.fetch(Constants.PURCHASE),
        statusMethods.fetch(Constants.TASK),
        statusMethods.fetch(Constants.ASSET_MOVEMENT),
        categoryMethods.fetchCategories(Constants.PROBLEM),
        categoryMethods.fetchCategories(Constants.CHANGE),
        categoryMethods.fetchCategories(Constants.RELEASE),
        categoryMethods.fetchCategories(Constants.ASSET),
        // Problem/Release/Purchase forms are loaded on demand by their approval detail pages;
        // prefetching them here hit "You do not have permission to {0}." on every portal load.
        ...(allowReqToAccessMyChanges.value ? [formMethods.fetchForm(Constants.CHANGE)] : []),
        ...(allowReqToAccessMyAsset.value || allowToLinkAsset.value
          ? [formMethods.fetchForm(Constants.ASSET)]
          : []),
        assetTypeMethods.fetchAssetTypes(),
        ciTypeMethods.fetchCiTypes()
      )

      if (licenseComputed.hasProjectRequesterLicense.value) {
        calls.push(
          formMethods.fetchForm(Constants.PROJECT),
          formMethods.fetchForm(Constants.TASK),
          projectRiskTypeMethods.fetchProjectRiskTypes(),
          projectTypeMethods.fetchProjectTypes(),
          customRulesMethods.fetchCustomRules(Constants.PROJECT),
          userGroupMethods.fetchUserGroups()
        )
      }
    }

    // Fire-and-forget; swallow errors so a failed background fetch never breaks the page.
    return Promise.allSettled(calls).catch((err) => {
      console.error('Failed to fetch support portal data', err)
    })
  }

  return async function initSupportPortalModule() {
    await initSupportPortalCore()
    // Not awaited — let first paint happen, then warm the rest in the background.
    initSupportPortalSecondary()
  }
}
