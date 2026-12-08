import Constants from '@constants'
import { usePageMethods } from '@state/page/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { usePriorityMethods } from '@state/priority/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useUserGroupMethods } from '@/state/user-group'
import { useTaskMethods } from '@/state/task/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useFormMethods } from '@state/form/helpers'
import config from '@/modules/my-tasks/config'

export function useInitTaskModule() {
  // Use helper methods instead of direct store access
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()
  // Use helper methods for all store operations
  const userGroupMethods = useUserGroupMethods()
  const taskMethods = useTaskMethods()
  const technicianMethods = useTechnicianMethods()
  const pageMethods = usePageMethods()
  const preferenceMethods = usePreferenceMethods()
  const formMethods = useFormMethods()
  // Only modulesStore doesn't have a helper yet
  const modulesStore = useModulesStore()

  return async function initTaskModule(moduleName, setCurrentModule = true) {
    if (!moduleName) return

    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }
    // Use helper methods for core operations
    await Promise.all([
      // Initialize preferences in one call (internally fetches both)
      statusMethods.fetch(moduleName),
      priorityMethods.fetchPriorities(),
      taskMethods.initTaskType(),
      userGroupMethods.initUserGroups(),
      technicianMethods.fetchTechnicians(),
      pageMethods.fetchPage(moduleName),
      preferenceMethods.initPreference(),
      formMethods.fetchForm(Constants.TASK),
    ])
  }
}
