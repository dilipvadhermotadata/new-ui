import { ref, computed } from 'vue'
import { getFrequentlyUsedModulesApi } from '@/state/module-usage/api'

/**
 * use-frequently-used-modules — the data-driven "Frequently Used Modules" hub
 * section.
 *
 * The backend returns a per-user, recency-ranked list of module KEYS (see
 * src/state/module-usage/api.js). This composable maps those keys back onto the
 * modules the user can actually see (`allItems` from useAdminModules), preserving
 * the server's ranking and silently dropping any key the user no longer has a
 * license/permission for.
 *
 * Cold start: a brand-new user has no usage yet, so we fall back to the curated
 * `frequentlyUsed: true` flags in admin-module-map.js — the same static list that
 * used to be the whole feature, now demoted to a sensible default.
 *
 * State is module-singleton (declared once, outside the function) so the list is
 * fetched a single time and shared across every consumer.
 */

// Server-ranked keys, most-frequent-first. Empty until the first fetch resolves.
const frequentKeys = ref([])
let inflight = null

// Per-user cache — must be cleared on logout so the next user in the same tab
// doesn't briefly see the previous user's frequently-used modules.
export function clearFrequentlyUsed() {
  frequentKeys.value = []
  inflight = null
}

/**
 * @param {import('vue').ComputedRef<Array>} allItems - visible admin modules (each with a `.key`)
 */
export function useFrequentlyUsedModules(allItems) {
  // Fetch once; concurrent callers share the same promise.
  const fetchFrequentlyUsed = (limit = 3) => {
    if (inflight) return inflight
    inflight = getFrequentlyUsedModulesApi(limit)
      .then((rows) => {
        frequentKeys.value = rows.map((row) => row.moduleKey).filter(Boolean)
        return frequentKeys.value
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }

  const frequentlyUsed = computed(() => {
    // No usage data → no section. We deliberately don't fall back to curated
    // defaults: the "Frequently Used Modules" section only appears once the
    // backend has real per-user usage to rank.
    if (!frequentKeys.value.length) return []
    const items = allItems.value || []
    const byKey = new Map(items.map((item) => [item.key, item]))
    // Preserve server ranking; drop keys that aren't currently visible.
    return frequentKeys.value.map((key) => byKey.get(key)).filter(Boolean)
  })

  return { frequentlyUsed, fetchFrequentlyUsed }
}
