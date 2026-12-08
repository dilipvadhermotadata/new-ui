import { storeToRefs } from 'pinia'
import { useUserCacheStore } from './userStore'

export const useUserCacheComputed = () => {
  const store = useUserCacheStore()
  const { users, cachedUser } = storeToRefs(store)
  return {
    users,
    cachedUser,
  }
}

export const useUserCacheMethods = () => {
  const store = useUserCacheStore()
  return {
    fetchCachedUser: store.fetchUser.bind(store),
    setCachedUser: store.setUser.bind(store),
    removeCachedUser: store.removeUser.bind(store),
    destroyUserCache: store.destroy.bind(store),
  }
}

export { useUserCacheStore }
