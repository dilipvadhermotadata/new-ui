import { ref } from 'vue'
import { getSupersededApi, getSupersededByApi } from '../../api/superseded-api'
import { UP } from './superseded-layout.js'

// The superseded DTO carries no child count (its `supersedesString` is always
// null), so the only way to know whether a node expands — and by how many — is
// to ask for its children. We do that for every rendered node, throttled, and
// keep the answer so expanding is instant.
const MAX_IN_FLIGHT = 6

export const cacheKey = (direction, uuid) => `${direction}:${uuid}`

export function useSupersededChildren() {
  // key -> array of child items. A missing key means "not asked yet".
  const cache = ref({})
  const inFlight = new Set()
  const queue = []
  let active = 0

  const fetchFor = (direction, uuid) =>
    direction === UP ? getSupersededByApi(uuid) : getSupersededApi(uuid)

  const drain = () => {
    while (active < MAX_IN_FLIGHT && queue.length) {
      const job = queue.shift()
      active += 1
      job().finally(() => {
        active -= 1
        drain()
      })
    }
  }

  const load = (direction, uuid) => {
    const key = cacheKey(direction, uuid)
    if (key in cache.value || inFlight.has(key)) return
    inFlight.add(key)
    queue.push(async () => {
      try {
        const { items } = await fetchFor(direction, uuid)
        cache.value = { ...cache.value, [key]: items }
      } catch {
        // A failed probe reads as "no children" rather than retrying forever.
        cache.value = { ...cache.value, [key]: [] }
      } finally {
        inFlight.delete(key)
      }
    })
    drain()
  }

  const childrenOf = (direction, uuid) => cache.value[cacheKey(direction, uuid)]

  return { cache, load, childrenOf, fetchFor }
}
