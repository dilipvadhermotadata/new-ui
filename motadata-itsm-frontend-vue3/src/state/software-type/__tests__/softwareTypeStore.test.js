import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@constants', () => ({
  default: {},
}))

vi.mock('../api.js', () => ({
  fetchSoftwareTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useSoftwareTypeStore } from '../softwareTypeStore.js'

describe('useSoftwareTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useSoftwareTypeStore()
  })

  describe('initial state', () => {
    it('has empty softwareTypes array', () => {
      expect(store.softwareTypes).toEqual([])
    })
  })

  describe('getters', () => {
    it('softwareTypeOptions returns empty array when no softwareTypes', () => {
      expect(store.softwareTypeOptions).toEqual([])
    })

    it('softwareTypeOptions maps softwareTypes to option shape', () => {
      store.$patch({
        softwareTypes: [
          { id: 1, name: 'Freeware', systemName: 'freeware', archived: false },
        ],
      })
      const opts = store.softwareTypeOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toMatchObject({
        key: 1,
        id: 1,
        value: 1,
        text: 'Freeware',
        label: 'Freeware',
        systemName: 'freeware',
        archived: false,
      })
    })

    it('softwareTypeOptions maps multiple items preserving order', () => {
      store.$patch({
        softwareTypes: [
          { id: 1, name: 'Freeware', systemName: 'freeware', archived: false },
          { id: 2, name: 'Commercial', systemName: 'commercial', archived: true },
        ],
      })
      const opts = store.softwareTypeOptions
      expect(opts).toHaveLength(2)
      expect(opts[0].key).toBe(1)
      expect(opts[1].archived).toBe(true)
    })
  })

  describe('actions', () => {
    describe('init', () => {
      it('calls fetch when logged in', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        fetchSoftwareTypeApi.mockResolvedValueOnce([{ id: 1 }])
        await store.init()
        expect(fetchSoftwareTypeApi).toHaveBeenCalled()
      })

      it('skips fetch when not logged in', async () => {
        const { isLoggedIn } = await import('@utils/auth')
        isLoggedIn.mockReturnValueOnce(false)
        const { fetchSoftwareTypeApi } = await import('../api.js')
        await store.init()
        expect(fetchSoftwareTypeApi).not.toHaveBeenCalled()
      })

      it('updates softwareTypes state after init', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        fetchSoftwareTypeApi.mockResolvedValueOnce([{ id: 1, name: 'Freeware' }])
        await store.init()
        expect(store.softwareTypes).toHaveLength(1)
      })
    })

    describe('fetch', () => {
      it('calls fetchSoftwareTypeApi with archived: true merged into params', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        await store.fetch()
        expect(fetchSoftwareTypeApi).toHaveBeenCalledWith({ archived: true })
      })

      it('passes additional params merged with archived: true', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        await store.fetch({ filter: 'active' })
        expect(fetchSoftwareTypeApi).toHaveBeenCalledWith({ filter: 'active', archived: true })
      })

      it('updates softwareTypes with returned data', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        fetchSoftwareTypeApi.mockResolvedValueOnce([
          { id: 1, name: 'Freeware' },
          { id: 2, name: 'Commercial' },
        ])
        await store.fetch()
        expect(store.softwareTypes).toHaveLength(2)
      })

      it('returns the fetched data', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        const mockData = [{ id: 1 }]
        fetchSoftwareTypeApi.mockResolvedValueOnce(mockData)
        const result = await store.fetch()
        expect(result).toEqual(mockData)
      })

      it('replaces previous softwareTypes with new data when force is true', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        store.$patch({ softwareTypes: [{ id: 1 }, { id: 2 }, { id: 3 }] })
        fetchSoftwareTypeApi.mockResolvedValueOnce([{ id: 10 }])
        await store.fetch({ force: true })
        expect(store.softwareTypes).toHaveLength(1)
        expect(store.softwareTypes[0].id).toBe(10)
      })

      it('skips fetch when data already exists and force is not set', async () => {
        const { fetchSoftwareTypeApi } = await import('../api.js')
        store.$patch({ softwareTypes: [{ id: 1 }, { id: 2 }] })
        await store.fetch()
        expect(fetchSoftwareTypeApi).not.toHaveBeenCalled()
      })
    })

    describe('destroy', () => {
      it('clears softwareTypes state', () => {
        store.$patch({ softwareTypes: [{ id: 1 }, { id: 2 }] })
        store.destroy()
        expect(store.softwareTypes).toEqual([])
      })

      it('can be called on already empty state without throwing', () => {
        expect(() => store.destroy()).not.toThrow()
        expect(store.softwareTypes).toEqual([])
      })
    })
  })
})
