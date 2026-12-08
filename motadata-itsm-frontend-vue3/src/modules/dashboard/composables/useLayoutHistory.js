import { ref, computed } from 'vue'
import { cloneDeep } from 'lodash-es'

/**
 * Undo/redo for a dashboard's dashlet layout.
 *
 * State is module-scoped rather than component-scoped on purpose: `edit.vue` binds
 * `:key="layoutRefreshCont"` to DashboardView and bumps it after every successful save,
 * so the view remounts on each layout change. Component-local history would be wiped
 * before the user could ever press undo.
 *
 * Keyed by dashboard id so switching boards does not offer you the previous board's steps.
 */
const stacks = new Map()

// One board is edited at a time; keep the last few so a back-and-forth does not grow forever.
const MAX_BOARDS = 3

function stackFor(dashboardId) {
  if (!stacks.has(dashboardId)) {
    if (stacks.size >= MAX_BOARDS) stacks.delete(stacks.keys().next().value)
    stacks.set(dashboardId, { entries: ref([]), index: ref(-1) })
  }
  return stacks.get(dashboardId)
}

export function useLayoutHistory(getDashboardId) {
  const current = () => stackFor(getDashboardId())

  const canUndo = computed(() => current().index.value > 0)
  const canRedo = computed(() => current().index.value < current().entries.value.length - 1)

  /** Seeds the baseline once per board — a remount must not discard the steps so far. */
  const init = (layout) => {
    const { entries, index } = current()
    if (entries.value.length) return
    entries.value = [cloneDeep(layout)]
    index.value = 0
  }

  const record = (layout) => {
    const { entries, index } = current()
    entries.value = [...entries.value.slice(0, index.value + 1), cloneDeep(layout)]
    index.value = entries.value.length - 1
  }

  const undo = () => {
    if (!canUndo.value) return null
    const { entries, index } = current()
    index.value -= 1
    return cloneDeep(entries.value[index.value])
  }

  const redo = () => {
    if (!canRedo.value) return null
    const { entries, index } = current()
    index.value += 1
    return cloneDeep(entries.value[index.value])
  }

  const reset = () => {
    const { entries, index } = current()
    entries.value = []
    index.value = -1
  }

  return { canUndo, canRedo, init, record, undo, redo, reset }
}
