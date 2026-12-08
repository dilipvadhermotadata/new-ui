import { useLocationMethods } from '@/state/location'
import { useDepartmentMethods } from '@/state/department'
import { useTechnicianMethods } from '@/state/technician/helpers'

export function useInitUserGroups() {
  const locationMethods = useLocationMethods()
  const departmentMethods = useDepartmentMethods()
  const technicianMethods = useTechnicianMethods()

  return async function initUserGroups() {
    return Promise.all([
      locationMethods.fetchLocation(),
      departmentMethods.fetchDepartments(),
      technicianMethods.initTechnicians(),
    ])
  }
}
