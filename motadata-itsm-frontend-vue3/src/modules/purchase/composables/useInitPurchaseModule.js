import Constants from '@/constants'
import { usePageMethods } from '@state/page/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useTechnicianMethods } from '@state/technician/helpers'
import { useCompanyMethods } from '@state/company/helpers'
import { useCurrencyMethods } from '@/state/currency'
import { useAssetTypeMethods } from '@state/asset-type/helpers'
import { useUserGroupMethods } from '@/state/user-group'
import { useModulesStore } from '@/state/modulesStore'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import { useFormMethods } from '@state/form/helpers'
import config from '@/modules/purchase/config'
export function useInitPurchaseModule() {
  const pageMethods = usePageMethods()
  const statusMethods = useStatusMethods()
  const preferenceMethods = usePreferenceMethods()
  const technicianMethods = useTechnicianMethods()
  const companyMethods = useCompanyMethods()
  const currencyMethods = useCurrencyMethods()
  const modulesStore = useModulesStore()
  const customRulesMethods = useCustomRulesMethods()
  const { initAssetTypes } = useAssetTypeMethods()
  const { fetchTechnicianGroups, fetchRequesterGroups } = useUserGroupMethods()
  const formMethods = useFormMethods()
  return async function initPurchaseModule(moduleName, setCurrentModule = true) {
    if (!moduleName) return

    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }
    // Initialize all the essentials required for listing
    await Promise.all([
      pageMethods.fetchPage(Constants.PURCHASE),
      preferenceMethods.initPreference(),
      statusMethods.fetch(Constants.PURCHASE),
      technicianMethods.initTechnicians(),
      companyMethods.initCompany(),
      currencyMethods.fetchCurrency(),
      fetchTechnicianGroups(),
      fetchRequesterGroups(),
      initAssetTypes(), // Initialize asset types for FlotoAssetTypePicker
      customRulesMethods.fetchCustomRules(Constants.PURCHASE),
      formMethods.fetchForm(Constants.PURCHASE),
    ])
  }
}
