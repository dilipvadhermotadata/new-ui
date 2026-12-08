import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { isRef } from 'vue'

// userStore.test.js covers the store itself. This file covers the helper
// surface components actually import — in particular that the methods stay
// bound to the store once destructured.

const apiGet = vi.hoisted(() => vi.fn())

vi.mock('@api', () => ({ default: { get: apiGet } }))
vi.mock('@data/user', () => ({ transformUser: (d) => ({ ...d, _transformed: true }) }))
vi.mock('@utils/public-id-codec', () => ({ encodePublicId: (id) => `enc-${id}` }))
vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

import { useUserCacheComputed, useUserCacheMethods, useUserCacheStore } from '../helpers'

const USER = { id: 7, name: 'Sam' }

let store

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  apiGet.mockResolvedValue(USER)
  store = useUserCacheStore()
  // the in-flight map is module-level, so it outlives a fresh pinia
  store.destroy()
})

describe('useUserCacheComputed', () => {
  it('exposes users and cachedUser as refs', () => {
    const { users, cachedUser } = useUserCacheComputed()
    expect(isRef(users)).toBe(true)
    expect(isRef(cachedUser)).toBe(true)
  })

  it('starts with an empty cache', () => {
    expect(useUserCacheComputed().users.value).toEqual({})
  })

  it('tracks the store as it fills', async () => {
    const { users } = useUserCacheComputed()
    await store.fetchUser(7)
    expect(Object.keys(users.value)).toHaveLength(1)
  })

  it('exposes cachedUser as a lookup function, not a value', () => {
    expect(typeof useUserCacheComputed().cachedUser.value).toBe('function')
  })

  it('resolves a cached user through that lookup', async () => {
    const { cachedUser } = useUserCacheComputed()
    await store.fetchUser(7)
    expect(cachedUser.value(7)).toMatchObject({ id: 7, name: 'Sam' })
  })

  it('returns nothing for a user that was never fetched', () => {
    expect(useUserCacheComputed().cachedUser.value(99)).toBeUndefined()
  })

  it('keys the lookup by params as well as id', async () => {
    const { cachedUser } = useUserCacheComputed()
    await store.fetchUser(7, { archived: true })
    expect(cachedUser.value(7, { archived: true })).toBeDefined()
    // a different param set is a different cache entry
    expect(cachedUser.value(7)).toBeUndefined()
  })

  it('hands every caller the same underlying state', () => {
    expect(useUserCacheComputed().users.value).toBe(useUserCacheComputed().users.value)
  })
})

describe('useUserCacheMethods', () => {
  it('exposes the four cache operations', () => {
    const m = useUserCacheMethods()
    expect(typeof m.fetchCachedUser).toBe('function')
    expect(typeof m.setCachedUser).toBe('function')
    expect(typeof m.removeCachedUser).toBe('function')
    expect(typeof m.destroyUserCache).toBe('function')
  })

  // The helpers .bind(store) precisely so a component can destructure them and
  // call them detached — an unbound action would lose `this` and throw.
  it('stays bound to the store when destructured', async () => {
    const { fetchCachedUser } = useUserCacheMethods()
    await expect(fetchCachedUser(7)).resolves.toMatchObject({ id: 7 })
    expect(store.users['7|{}']).toBeDefined()
  })

  it('stays bound for setCachedUser', async () => {
    const { fetchCachedUser, setCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    setCachedUser({ id: 7, name: 'Renamed' })
    expect(store.users['7|{}'].name).toBe('Renamed')
  })

  it('stays bound for removeCachedUser', async () => {
    const { fetchCachedUser, removeCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    removeCachedUser(7)
    expect(store.users['7|{}']).toBeUndefined()
  })

  it('stays bound for destroyUserCache', async () => {
    const { fetchCachedUser, destroyUserCache } = useUserCacheMethods()
    await fetchCachedUser(7)
    destroyUserCache()
    expect(store.users).toEqual({})
  })
})

describe('useUserCacheMethods — delegation', () => {
  it('fetchCachedUser forwards id and params to the store', async () => {
    const spy = vi.spyOn(store, 'fetchUser')
    // re-read the helpers so they bind the spied action
    await useUserCacheMethods().fetchCachedUser(7, { archived: true })
    expect(spy).toHaveBeenCalledWith(7, { archived: true })
  })

  it('fetchCachedUser queries the encoded id', async () => {
    await useUserCacheMethods().fetchCachedUser(7)
    expect(apiGet).toHaveBeenCalledWith('user/enc-7', { params: {} })
  })

  it('fetchCachedUser serves the cache without a second request', async () => {
    const { fetchCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    await fetchCachedUser(7)
    expect(apiGet).toHaveBeenCalledTimes(1)
  })

  it('setCachedUser ignores a user with no id', async () => {
    const { fetchCachedUser, setCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    setCachedUser(null)
    setCachedUser({ name: 'no id' })
    expect(store.users['7|{}'].name).toBe('Sam')
  })

  it('removeCachedUser ignores a missing id', async () => {
    const { fetchCachedUser, removeCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    removeCachedUser(null)
    expect(store.users['7|{}']).toBeDefined()
  })

  it('lets the next fetch hit the api again after a removal', async () => {
    const { fetchCachedUser, removeCachedUser } = useUserCacheMethods()
    await fetchCachedUser(7)
    removeCachedUser(7)
    await fetchCachedUser(7)
    expect(apiGet).toHaveBeenCalledTimes(2)
  })
})

describe('state/user index', () => {
  it('re-exports the helper surface and the store', () => {
    expect(typeof useUserCacheComputed).toBe('function')
    expect(typeof useUserCacheMethods).toBe('function')
    expect(typeof useUserCacheStore).toBe('function')
  })

  it('re-exports the same store the helpers use', () => {
    expect(useUserCacheStore()).toBe(store)
  })
})
