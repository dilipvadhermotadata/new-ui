import { computed } from 'vue'
import { usePreferenceComputed } from '@/state/preference/helpers'

export const DASHBOARD_CREATE = 'dashboard.create'
export const DASHBOARD_UPDATE = 'dashboard.update'
export const DASHBOARD_DELETE = 'dashboard.delete'

// Delete-only users get 403 from the history endpoint, so it is not a write surface for them.
const DASHBOARD_WRITE_PERMISSIONS = [DASHBOARD_CREATE, DASHBOARD_UPDATE]

/**
 * Dashboard write permissions.
 *
 * Per-dashboard edit/delete is NOT derived here: it comes from the server flags
 * `canEdit` / `canDelete`, which already fold in ownership, access level and
 * permission. Only create-type actions and "any write" surfaces are permission-gated.
 */
export function useDashboardPermissions() {
  const { myAllowedModules } = usePreferenceComputed()

  const hasPermission = (permission) => (myAllowedModules.value || []).indexOf(permission) >= 0

  const dashboardCanCreate = computed(() => hasPermission(DASHBOARD_CREATE))

  const dashboardHasAnyWrite = computed(() => DASHBOARD_WRITE_PERMISSIONS.some(hasPermission))

  // The management list is where rows get deleted, so delete-only users must reach it.
  const dashboardCanOpenManagement = computed(
    () => dashboardHasAnyWrite.value || hasPermission(DASHBOARD_DELETE)
  )

  return { dashboardCanCreate, dashboardHasAnyWrite, dashboardCanOpenManagement }
}
