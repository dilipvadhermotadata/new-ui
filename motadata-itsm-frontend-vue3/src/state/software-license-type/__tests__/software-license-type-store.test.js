import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const getTypes = vi.hoisted(() => vi.fn())
const loggedIn = vi.hoisted(() => ({ value: true }))

vi.mock('@/modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypesApi: getTypes,
  getSoftwareLicenseTypeApi: vi.fn(),
}))
vi.mock('@utils/auth', () => ({ isLoggedIn: () => loggedIn.value }))

import { useSoftwareLicenseTypeStore } from '../softwareLicenseTypeStore'
import { useSoftwareLicenseTypeComputed, useSoftwareLicenseTypeMethods } from '../helpers'
import { getSoftwareLicenseTypesApi } from '../api'

const TYPES = [
  { id: 1, name: 'Perpetual', systemName: 'perpetual', archived: false },
  { id: 2, name: 'Subscription', systemName: 'subscription', archived: true },
]

const deferred = () => {
  let resolve
  const promise = new Promise((r) => {
    resolve = r
  })
  return { promise, resolve }
}

let store

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  loggedIn.value = true
  getTypes.mockResolvedValue({ items: TYPES })
  store = useSoftwareLicenseTypeStore()
  // the in-flight guard is module-level, so it survives a fresh pinia
  store.destroy()
})

describe('softwareLicenseTypeStore — state and getters', () => {
  it('starts empty', () => {
    expect(store.softwareLicenseTypes).toEqual([])
    expect(store.softwareLicenseTypeOptions).toEqual([])
  })

  it('projects each type onto every key shape the pickers expect', async () => {
    await store.fetch()
    expect(store.softwareLicenseTypeOptions[0]).toMatchObject({
      key: 1,
      id: 1,
      value: 1,
      text: 'Perpetual',
      label: 'Perpetual',
      systemName: 'perpetual',
      archived: false,
    })
  })

  it('keeps archived types in the options so existing references still resolve', async () => {
    await store.fetch()
    expect(store.softwareLicenseTypeOptions.map((o) => o.id)).toEqual([1, 2])
    expect(store.softwareLicenseTypeOptions[1].archived).toBe(true)
  })

  it('preserves fields the projection does not name', async () => {
    getTypes.mockResolvedValue({ items: [{ id: 3, name: 'OEM', description: 'bundled' }] })
    await store.fetch()
    expect(store.softwareLicenseTypeOptions[0].description).toBe('bundled')
  })
})

describe('softwareLicenseTypeStore — fetch', () => {
  it('loads the types on the first call', async () => {
    await expect(store.fetch()).resolves.toEqual(TYPES)
    expect(store.softwareLicenseTypes).toEqual(TYPES)
    expect(getTypes).toHaveBeenCalledTimes(1)
  })

  it('serves the cache on a second call without hitting the api', async () => {
    await store.fetch()
    await expect(store.fetch()).resolves.toEqual(TYPES)
    expect(getTypes).toHaveBeenCalledTimes(1)
  })

  it('refetches when forced', async () => {
    await store.fetch()
    getTypes.mockResolvedValue({ items: [{ id: 9, name: 'Trial' }] })
    await store.fetch({ force: true })
    expect(getTypes).toHaveBeenCalledTimes(2)
    expect(store.softwareLicenseTypes).toEqual([{ id: 9, name: 'Trial' }])
  })

  it('shares one request between concurrent callers', async () => {
    const { promise, resolve } = deferred()
    getTypes.mockReturnValue(promise)
    const a = store.fetch()
    const b = store.fetch()
    resolve({ items: TYPES })
    await expect(Promise.all([a, b])).resolves.toEqual([TYPES, TYPES])
    expect(getTypes).toHaveBeenCalledTimes(1)
  })

  it('allows a new request once the shared one settles', async () => {
    await store.fetch()
    await store.fetch({ force: true })
    expect(getTypes).toHaveBeenCalledTimes(2)
  })

  it('releases the in-flight guard when the request fails', async () => {
    getTypes.mockRejectedValueOnce(new Error('boom'))
    await expect(store.fetch()).rejects.toThrow('boom')
    getTypes.mockResolvedValue({ items: TYPES })
    await expect(store.fetch()).resolves.toEqual(TYPES)
    expect(getTypes).toHaveBeenCalledTimes(2)
  })

  it('freezes the loaded list against accidental mutation', async () => {
    await store.fetch()
    expect(Object.isFrozen(store.softwareLicenseTypes)).toBe(true)
  })

  it('caches an empty result as a miss, not a hit', async () => {
    getTypes.mockResolvedValue({ items: [] })
    await store.fetch()
    await store.fetch()
    // an empty list leaves length at 0, so the cache check re-queries
    expect(getTypes).toHaveBeenCalledTimes(2)
  })
})

describe('softwareLicenseTypeStore — init', () => {
  it('loads the types for a logged-in user', async () => {
    await store.init()
    expect(getTypes).toHaveBeenCalledTimes(1)
    expect(store.softwareLicenseTypes).toEqual(TYPES)
  })

  it('stays quiet when nobody is logged in', async () => {
    loggedIn.value = false
    await store.init()
    expect(getTypes).not.toHaveBeenCalled()
    expect(store.softwareLicenseTypes).toEqual([])
  })
})

describe('softwareLicenseTypeStore — destroy', () => {
  it('clears the cached types', async () => {
    await store.fetch()
    store.destroy()
    expect(store.softwareLicenseTypes).toEqual([])
    expect(store.softwareLicenseTypeOptions).toEqual([])
  })

  it('lets the next fetch hit the api again', async () => {
    await store.fetch()
    store.destroy()
    await store.fetch()
    expect(getTypes).toHaveBeenCalledTimes(2)
  })

  it('abandons an in-flight request instead of reusing it', async () => {
    const { promise, resolve } = deferred()
    getTypes.mockReturnValue(promise)
    store.fetch()
    store.destroy()
    getTypes.mockResolvedValue({ items: TYPES })
    await store.fetch()
    expect(getTypes).toHaveBeenCalledTimes(2)
    resolve({ items: [] })
  })
})

describe('software-license-type helpers', () => {
  it('exposes the state as refs that track the store', async () => {
    const { softwareLicenseTypes, softwareLicenseTypeOptions } = useSoftwareLicenseTypeComputed()
    expect(softwareLicenseTypes.value).toEqual([])
    await store.fetch()
    expect(softwareLicenseTypes.value).toEqual(TYPES)
    expect(softwareLicenseTypeOptions.value).toHaveLength(2)
  })

  it('exposes fetch and destroy bound to the store', async () => {
    const { fetchSoftwareLicenseType, destroySoftwareLicenseType } = useSoftwareLicenseTypeMethods()
    await fetchSoftwareLicenseType()
    expect(store.softwareLicenseTypes).toEqual(TYPES)
    destroySoftwareLicenseType()
    expect(store.softwareLicenseTypes).toEqual([])
  })

  it('forwards fetch options through the helper', async () => {
    const { fetchSoftwareLicenseType } = useSoftwareLicenseTypeMethods()
    await fetchSoftwareLicenseType()
    await fetchSoftwareLicenseType({ force: true })
    expect(getTypes).toHaveBeenCalledTimes(2)
  })

  it('hands every caller the same store instance', () => {
    expect(useSoftwareLicenseTypeComputed().softwareLicenseTypes.value).toBe(
      store.softwareLicenseTypes
    )
  })
})

describe('software-license-type index', () => {
  it('re-exports the api surface alongside the store and helpers', () => {
    expect(getSoftwareLicenseTypesApi).toBe(getTypes)
    expect(typeof useSoftwareLicenseTypeStore).toBe('function')
    expect(typeof useSoftwareLicenseTypeComputed).toBe('function')
    expect(typeof useSoftwareLicenseTypeMethods).toBe('function')
  })
})
