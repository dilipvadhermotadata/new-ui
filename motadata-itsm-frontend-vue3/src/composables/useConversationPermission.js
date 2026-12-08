import Constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference'
import { useAuthComputed } from '@/state/auth/helpers'

const GATED_MODULES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.PROJECT,
]

// Solution/diagnosis/conclusion are saved through the work API, which the server does not gate.
const GATED_TYPES = ['note', 'technician_to_requester', 'forward_notification', 'collaborate']

/**
 * Role-based conversation permissions (Improvement 47535). Notes have their own permission
 * set; every other gated type uses the conversations set. Portal users are left to the server,
 * and super admins pass every server permission check, so neither is gated here.
 */
export function useConversationPermissions() {
  const { myAllowedModules } = usePreferenceComputed()
  const { isPortalLogin, user } = useAuthComputed()

  const hasConversationPermission = (moduleName, type, action) => {
    if (user?.value?.isSuperAdmin || user?.value?.superAdminRole) {
      return true
    }
    // Requester roles carry only project permissions; other portal modules are left to the server.
    if (isPortalLogin?.value && moduleName !== Constants.PROJECT) {
      return true
    }
    if (!GATED_MODULES.includes(moduleName) || !GATED_TYPES.includes(type)) {
      return true
    }
    const group = type === 'note' ? 'notes' : 'conversations'
    return (myAllowedModules?.value || []).includes(`${moduleName}.${group}.${action}`)
  }

  const canCreateConversation = (moduleName, type) =>
    hasConversationPermission(moduleName, type, 'create')

  // Only notes have an Update permission; other conversations rely on the server's canEdit flag.
  const canUpdateConversation = (moduleName, type) =>
    type !== 'note' || hasConversationPermission(moduleName, type, 'update')

  const canDeleteConversation = (moduleName, type) =>
    hasConversationPermission(moduleName, type, 'delete')

  return {
    hasConversationPermission,
    canCreateConversation,
    canUpdateConversation,
    canDeleteConversation,
  }
}
