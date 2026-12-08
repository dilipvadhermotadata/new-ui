import Constants from '@/constants'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { usePriorityMethods } from '@/state/priority/helpers'

export function useInitDashboard() {
  const technicianMethods = useTechnicianMethods()
  const userGroupMethods = useUserGroupMethods()
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()

  return async function initDashboard() {
    await Promise.all([
      technicianMethods.fetchTechnicians(),
      userGroupMethods.fetchTechnicianGroups(),
      statusMethods.fetch(Constants.REQUEST),
      statusMethods.fetch(Constants.TASK),
      priorityMethods.fetchPriorities(),
    ])
  }
}
