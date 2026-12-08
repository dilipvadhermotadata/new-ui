import { computed, toValue, watch } from 'vue'
import { useUserCacheComputed, useUserCacheMethods } from '@/state/user/helpers'

/**
 * Display name of a user (requester or technician) by id, through the global
 * user cache — the split-view hover card needs plain text where the page itself
 * renders a FlotoUserDrawer. Null until the user has been fetched.
 */
export function useCachedUserName(idGetter) {
  const { cachedUser } = useUserCacheComputed()
  const { fetchCachedUser } = useUserCacheMethods()

  watch(
    () => toValue(idGetter),
    (id) => {
      if (id) fetchCachedUser(id).catch(() => {})
    },
    { immediate: true }
  )

  return computed(() => {
    const id = toValue(idGetter)
    return id ? cachedUser.value(id)?.name || null : null
  })
}
