import { ref } from 'vue'
import Uniq from 'lodash/uniq'
import { useComputerGroupMethods } from '@/state/computer-group/helpers'

/**
 * Endpoint Group column names for endpoint lists. Names are merged by id and never
 * replaced, so a slow response for an earlier page can't wipe the names now on screen.
 */
export function useComputerGroupNames() {
  const { resolveComputerGroups } = useComputerGroupMethods()
  const names = ref({})

  function loadComputerGroupNames(items = []) {
    const ids = Uniq(items.flatMap((i) => i.computerGroupIds || []))
    if (!ids.length) return Promise.resolve()
    return resolveComputerGroups(ids).then((groups) => {
      groups.forEach((g) => {
        names.value[g.id] = g.name
      })
    })
  }

  // A list, not a joined string: group names may contain commas.
  function getComputerGroupNames(ids = []) {
    return ids.map((id) => names.value[id]).filter(Boolean)
  }

  return { loadComputerGroupNames, getComputerGroupNames }
}
