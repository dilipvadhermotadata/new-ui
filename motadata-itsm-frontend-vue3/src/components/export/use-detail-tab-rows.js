import { ref } from 'vue'

// Gates a detail tab's Download button on the TAB having rows, not on the current in-tab search
// matching any: a filtered fetch may only turn the flag on, never off.

export function useDetailTabRows() {
  const hasRows = ref(false)

  function trackRows(data, { filtered = false } = {}) {
    const rowCount = ((data || {}).items || []).length
    if (rowCount > 0) {
      hasRows.value = true
    } else if (!filtered) {
      hasRows.value = false
    }
    return data
  }

  return { hasRows, trackRows }
}

export function hasSearchCriteria(criterias) {
  return ((criterias || {}).quals || []).length > 0
}
