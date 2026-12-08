import Constants from '@constants'
import { usePageMethods } from '@/state/page'
import { usePriorityMethods } from '@state/priority/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { useLocationMethods } from '@state/location'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useProjectTypeMethods } from '@/state/project-type/helpers'
import { useTaskMethods } from '@/state/task/helpers'

/**
 * Composable for initializing the Project module
 * Handles all required data fetching and store initialization
 */
export function useInitProjectModule() {
  const pageMethods = usePageMethods()
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()
  const customRulesMethods = useCustomRulesMethods()
  const preferenceMethods = usePreferenceMethods()
  const locationMethods = useLocationMethods()
  const projectTypeMethods = useProjectTypeMethods()
  const taskMethods = useTaskMethods()

  const initProjectModule = async () => {
    try {
      await Promise.all([
        preferenceMethods.initPreference(),
        pageMethods.fetchPage(Constants.PROJECT),
        statusMethods.fetch(Constants.PROJECT),
        statusMethods.fetchTaskStatus(),
        priorityMethods.fetchPriorities(),
        projectTypeMethods.fetchProjectTypes(),
        locationMethods.fetchLocation(),
        customRulesMethods.fetchCustomRules(Constants.PROJECT),
        taskMethods.fetchTaskType(),
      ])
    } catch (error) {
      throw error
    }
  }

  return initProjectModule
}
