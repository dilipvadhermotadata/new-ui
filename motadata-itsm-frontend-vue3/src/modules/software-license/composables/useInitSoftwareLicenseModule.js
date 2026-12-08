import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { useFormMethods } from '@state/form/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import config from '@/modules/software-license/config'
import { useStatusMethods } from '@state/status/helpers'
import { useCurrencyMethods } from '@/state/currency'
import { useDepartmentMethods } from '@state/department/helpers'
import { useLocationMethods } from '@state/location/helpers'

export function useInitSoftwareLicenseModule() {
  const modulesStore = useModulesStore()
  const formMethods = useFormMethods()
  const preferenceMethods = usePreferenceMethods()
  const statusMethods = useStatusMethods()
  const currencyMethods = useCurrencyMethods()
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()

  return async function initSoftwareLicenseModule(moduleName) {
    if (!moduleName) return

    modulesStore.setCurrentModule(config.routeNamePrefix)

    await Promise.all([
      preferenceMethods.initPreference(),
      formMethods.fetchForm(Constants.SOFTWARE_LICENSE),
      statusMethods.fetch(Constants.ASSET),
      currencyMethods.fetchCurrency(),
      // Location/department pickers only read these stores; they never fetch on their own.
      departmentMethods.fetchDepartments(),
      locationMethods.fetchLocation(),
    ])
  }
}
