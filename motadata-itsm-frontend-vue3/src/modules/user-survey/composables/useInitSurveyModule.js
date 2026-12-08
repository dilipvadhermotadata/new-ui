import { useDepartmentMethods } from '@/state/department/helpers'
import { useLocationMethods } from '@/state/location/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useCompanyMethods } from '@/state/company/helpers'

export function useInitSurveyModule() {
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()
  const technicianMethods = useTechnicianMethods()
  const userGroupMethods = useUserGroupMethods()
  const companyMethods = useCompanyMethods()

  return async function initSurveyModule() {
    await Promise.all([
      departmentMethods.fetchDepartments(),
      locationMethods.fetchLocation(),
      technicianMethods.initTechnicians(),
      userGroupMethods.initUserGroups(),
      companyMethods.initCompany(),
      // Saved searches load from the list (usePersistedSearch): the admin shell remounts this
      // module on every path change, so fetching here reset the search bar on each back-navigation.
    ])
  }
}
