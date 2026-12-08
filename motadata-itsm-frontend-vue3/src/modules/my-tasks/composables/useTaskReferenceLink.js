import { computed, toValue } from 'vue'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'

const TICKET_MODULES = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]

// Route to the record a task belongs to; undefined on the portal or for a
// parent module without a detail page.
export function useTaskReferenceLink(resource) {
  const { isPortalLogin } = useAuthComputed()
  const modulesStore = useModulesStore()

  return computed(() => {
    const task = toValue(resource)
    if (isPortalLogin.value || !task?.parentId) return undefined
    if (task.moduleName === constants.PROJECT) {
      return modulesStore.getModuleRoute('project', 'view', { params: { id: task.parentId } })
    }
    if (TICKET_MODULES.includes(task.moduleName)) {
      return modulesStore.getModuleRoute('ticket', 'view', {
        params: { ticketType: task.moduleName, id: task.parentId },
      })
    }
    return undefined
  })
}
