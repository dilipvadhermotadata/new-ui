import { ref, shallowRef, computed, watch, unref, onScopeDispose, getCurrentScope } from 'vue'
import { getWorkApi } from '@/components/conversation/api'

// Deduplicates GET /{module}/{id}/work across the consumers that render the same
// ticket at once — the Planning tab, the Change/Release Calendar and the Problem
// meta chips each used to fetch it separately on mount.
//
// The cached value is a shared ref, not a snapshot: WorkDetail writes its saved
// unit straight back through v-model, and because the ref deep-wraps the object
// every other consumer sees that edit without a refetch.
//
// Entries are reference-counted and dropped once the last consumer goes away, so
// this stays a request-dedupe and never becomes a stale cross-visit cache: an
// edit made elsewhere is picked up the next time the ticket is opened.
const cache = new Map()

function acquire(cacheKey, moduleName, id) {
  let entry = cache.get(cacheKey)
  if (entry) {
    entry.refs += 1
    return entry
  }

  entry = { refs: 1, work: ref({}), loading: ref(true) }
  entry.load = () => {
    entry.loading.value = true
    return getWorkApi(moduleName, id)
      .then((data) => {
        entry.work.value = data || {}
      })
      .catch(() => {
        entry.work.value = {}
      })
      .finally(() => {
        entry.loading.value = false
      })
  }
  cache.set(cacheKey, entry)
  entry.load()
  return entry
}

function release(cacheKey) {
  const entry = cache.get(cacheKey)
  if (!entry) return
  entry.refs -= 1
  if (entry.refs <= 0) cache.delete(cacheKey)
}

/**
 * Shared work units (rootCause / symptomps / impact / workaround / rolloutPlan /
 * backoutPlan / buildPlan / testPlan / solution) for one ticket.
 *
 * @param {import('vue').Ref<string>|string} moduleName
 * @param {import('vue').Ref<number>|number} resourceId
 * @param {{enabled?: () => boolean}} [options] skip fetching entirely when false
 */
export function useTicketWork(moduleName, resourceId, options = {}) {
  const { enabled = () => true } = options

  const entry = shallowRef(null)
  let attachedKey = null

  function detach() {
    if (!attachedKey) return
    release(attachedKey)
    attachedKey = null
    entry.value = null
  }

  // Keyed rather than mount-once, so a pane that switches to another ticket
  // without remounting (split view) follows it.
  watch(
    () => {
      const m = unref(moduleName)
      const id = unref(resourceId)
      return m && id && enabled() ? { key: `${m}:${id}`, m, id } : null
    },
    (next) => {
      if (next?.key === attachedKey) return
      detach()
      if (!next) return
      entry.value = acquire(next.key, next.m, next.id)
      attachedKey = next.key
    },
    { immediate: true }
  )

  if (getCurrentScope()) onScopeDispose(detach)

  // The `{}` fallback is allocated inside the computed, so it is stable while no
  // entry is attached (computeds cache) and private to this consumer — a shared
  // module-level constant would leak one consumer's writes into every other, and
  // freezing it would turn a stray `work.value.x = …` into a thrown TypeError.
  const work = computed({
    get: () => entry.value?.work.value ?? {},
    set: (value) => {
      if (entry.value) entry.value.work.value = value
    },
  })

  const loading = computed(() => entry.value?.loading.value ?? false)

  function refresh() {
    return entry.value ? entry.value.load() : Promise.resolve()
  }

  return { work, loading, refresh }
}

/** Test seam — drops every cached ticket. */
export function clearTicketWorkCache() {
  cache.clear()
}
