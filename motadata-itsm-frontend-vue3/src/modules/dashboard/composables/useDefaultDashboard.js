import { ref, computed } from 'vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import CONSTANTS from '@/constants'
import { useDashboardApi } from './useDashboardApi'

// set the moment a board is marked, so every reader flips before the preference refetch lands
const marked = ref(null)

/**
 * The user's default landing board. The server keeps one per user on the dashboard
 * preference (`defaultLanding`); the older module-level default is only a fallback.
 */
export function useDefaultDashboard(getDashboards = () => []) {
  const { dashboardPreferenceForUser, defaultSearchId } = usePreferenceComputed()
  const { fetchPreferences } = usePreferenceMethods()
  const { updateDashboardPreferenceApi } = useDashboardApi()

  const defaultDashboardId = computed(() => {
    if (marked.value) return marked.value
    const fromList = (getDashboards() || []).find((d) => d.defaultLanding)
    if (fromList) return fromList.id
    // the store hands back `{}` until preferences load
    const prefs = dashboardPreferenceForUser.value
    const fromPreference = Array.isArray(prefs) && prefs.find((p) => p.defaultLanding)
    if (fromPreference) return fromPreference.dashboardId
    return defaultSearchId.value(CONSTANTS.DASHBOARD)
  })

  // setting it on one board clears it on the user's others, server-side
  const setDefaultDashboard = (dashboardId) =>
    updateDashboardPreferenceApi(dashboardId, { defaultLanding: true }).then(() => {
      marked.value = dashboardId
      return fetchPreferences()
    })

  return { defaultDashboardId, setDefaultDashboard }
}
