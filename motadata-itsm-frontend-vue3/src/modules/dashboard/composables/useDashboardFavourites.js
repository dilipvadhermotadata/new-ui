import { computed } from 'vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import CONSTANTS from '@/constants'

const moduleName = CONSTANTS.DASHBOARD

// Same per-module preference the service catalog stars use, so a board favourited here
// is favourited everywhere that reads the list.
export function useDashboardFavourites() {
  const { favouriteItems } = usePreferenceComputed()
  const { updateModulePreference, fetchPreferences } = usePreferenceMethods()

  const favouriteIds = computed(() => favouriteItems.value(moduleName))
  // Set, not the raw array: every row asks whether it is favourited, so an `includes` is a
  // full scan per row — O(n²) across a tenant with hundreds of boards.
  const favouriteIdSet = computed(() => new Set(favouriteIds.value))

  const toggleFavourite = (dashboard) => {
    const ids = favouriteIds.value
    return updateModulePreference({
      moduleName,
      favouriteItems: ids.includes(dashboard.id)
        ? ids.filter((id) => id !== dashboard.id)
        : [...ids, dashboard.id],
    }).then(fetchPreferences)
  }

  return { favouriteIdSet, toggleFavourite }
}
