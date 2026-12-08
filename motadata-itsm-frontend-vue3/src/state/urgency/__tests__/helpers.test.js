import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getUrgenciesApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { useUrgencyComputed, useUrgencyMethods } from '../helpers.js'
import { useUrgencyStore } from '../urgencyStore.js'

describe('Urgency Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useUrgencyComputed', () => {
    it('returns reactive urgencies ref with initial empty array', () => {
      const { urgencies } = useUrgencyComputed()
      expect(urgencies.value).toEqual([])
    })

    it('urgencies ref updates reactively when store changes', () => {
      const store = useUrgencyStore()
      const { urgencies } = useUrgencyComputed()
      expect(urgencies.value).toHaveLength(0)
      store.$patch({ urgencies: [{ id: 1, name: 'Critical' }] })
      expect(urgencies.value).toHaveLength(1)
    })

    it('returns urgencyOptions getter ref with initial empty array', () => {
      const { urgencyOptions } = useUrgencyComputed()
      expect(urgencyOptions.value).toEqual([])
    })

    it('urgencyOptions ref reflects store getter reactively', () => {
      const store = useUrgencyStore()
      const { urgencyOptions } = useUrgencyComputed()
      store.$patch({
        urgencies: [
          { id: 1, name: 'Critical', color: '#f00', default: true },
        ],
      })
      expect(urgencyOptions.value).toHaveLength(1)
      expect(urgencyOptions.value[0]).toMatchObject({ key: 1, text: 'Critical' })
    })

    it('returns both urgencies and urgencyOptions', () => {
      const computed = useUrgencyComputed()
      expect(computed).toHaveProperty('urgencies')
      expect(computed).toHaveProperty('urgencyOptions')
    })
  })

  describe('useUrgencyMethods', () => {
    it('exposes initUrgencies function', () => {
      const methods = useUrgencyMethods()
      expect(typeof methods.initUrgencies).toBe('function')
    })

    it('exposes fetchUrgencies function', () => {
      const methods = useUrgencyMethods()
      expect(typeof methods.fetchUrgencies).toBe('function')
    })

    it('exposes destroyUrgencies function', () => {
      const methods = useUrgencyMethods()
      expect(typeof methods.destroyUrgencies).toBe('function')
    })

    it('destroyUrgencies clears the store state', () => {
      const store = useUrgencyStore()
      store.$patch({ urgencies: [{ id: 1 }] })
      const { destroyUrgencies } = useUrgencyMethods()
      destroyUrgencies()
      expect(store.urgencies).toEqual([])
    })

    it('fetchUrgencies updates store state', async () => {
      const { getUrgenciesApi } = await import('../api.js')
      getUrgenciesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useUrgencyStore()
      const { fetchUrgencies } = useUrgencyMethods()
      await fetchUrgencies()
      expect(store.urgencies).toHaveLength(2)
    })
  })
})
