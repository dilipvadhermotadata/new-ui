import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  fetchSourceApi: vi.fn().mockResolvedValue([]),
  getSourceApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { useSourceComputed, useSourceMethods } from '../helpers.js'
import { useSourceStore } from '../sourceStore.js'

describe('Source Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useSourceComputed', () => {
    it('returns reactive sources ref with initial empty array', () => {
      const { sources } = useSourceComputed()
      expect(sources.value).toEqual([])
    })

    it('sources ref updates reactively when store changes', () => {
      const store = useSourceStore()
      const { sources } = useSourceComputed()
      expect(sources.value).toHaveLength(0)
      store.$patch({ sources: [{ id: 1, name: 'Email' }] })
      expect(sources.value).toHaveLength(1)
    })

    it('returns sourceOptions getter ref with initial empty array', () => {
      const { sourceOptions } = useSourceComputed()
      expect(sourceOptions.value).toEqual([])
    })

    it('sourceOptions ref reflects store getter reactively', () => {
      const store = useSourceStore()
      const { sourceOptions } = useSourceComputed()
      store.$patch({
        sources: [
          { id: 1, name: 'Email', systemName: 'email', archived: false },
        ],
      })
      expect(sourceOptions.value).toHaveLength(1)
      expect(sourceOptions.value[0]).toMatchObject({ key: 1, text: 'Email' })
    })

    it('returns both sources and sourceOptions', () => {
      const computed = useSourceComputed()
      expect(computed).toHaveProperty('sources')
      expect(computed).toHaveProperty('sourceOptions')
    })

    it('sources ref reflects multiple store items', () => {
      const store = useSourceStore()
      const { sources } = useSourceComputed()
      store.$patch({
        sources: [
          { id: 1, name: 'Email' },
          { id: 2, name: 'Phone' },
          { id: 3, name: 'Portal' },
        ],
      })
      expect(sources.value).toHaveLength(3)
    })
  })

  describe('useSourceMethods', () => {
    it('exposes fetchSource function', () => {
      const methods = useSourceMethods()
      expect(typeof methods.fetchSource).toBe('function')
    })

    it('exposes destroySource function', () => {
      const methods = useSourceMethods()
      expect(typeof methods.destroySource).toBe('function')
    })

    it('exposes initSource function', () => {
      const methods = useSourceMethods()
      expect(typeof methods.initSource).toBe('function')
    })

    it('destroySource clears the store state', () => {
      const store = useSourceStore()
      store.$patch({ sources: [{ id: 1 }] })
      const { destroySource } = useSourceMethods()
      destroySource()
      expect(store.sources).toEqual([])
    })

    it('fetchSource updates store state', async () => {
      const { fetchSourceApi } = await import('../api.js')
      fetchSourceApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useSourceStore()
      const { fetchSource } = useSourceMethods()
      await fetchSource()
      expect(store.sources).toHaveLength(2)
    })
  })
})
