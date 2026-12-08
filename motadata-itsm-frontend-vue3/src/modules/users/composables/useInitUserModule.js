import { useDepartmentMethods } from '@state/department/helpers'
import { useLocationMethods } from '@state/location/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useStatusMethods } from '@state/status/helpers'
import { usePriorityMethods } from '@state/priority/helpers'
import { useFormMethods } from '@state/form/helpers'
import constants from '@/constants'
import config from '../config.js'

export function useInitUserModule() {
  const departmentMethods = useDepartmentMethods()
  const locationMethods = useLocationMethods()
  const userGroupMethods = useUserGroupMethods()
  const modulesStore = useModulesStore()
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()
  const formMethods = useFormMethods()

  return async function initUserModule(userType) {
    if (!userType) return

    modulesStore.setCurrentModule(config.name)

    await Promise.all([
      // Bulk update and the list's available-columns picker both read the User
      // form definition; nothing else in this module fetches it.
      formMethods.fetchForm(constants.USER),
      // Saved searches load from the list (usePersistedSearch), so a remount keeps the search bar.
      locationMethods.fetchLocation(),
      departmentMethods.fetchDepartments(),
      userGroupMethods.fetchRequesterGroups(),
      userGroupMethods.fetchTechnicianGroups(),
      statusMethods.fetch(constants.REQUEST),
      priorityMethods.fetchPriorities(),
    ])
  }
}
