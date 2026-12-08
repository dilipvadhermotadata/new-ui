import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  fetchImpactsApi: vi.fn().mockResolvedValue([]),
  getImpactsApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { useImpactComputed, useImpactMethods } from '../helpers.js'
import { useImpactStore } from '../impactStore.js'

describe('Impact Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useImpactComputed', () => {
    it('returns reactive impacts ref with initial empty array', () => {
      const { impacts } = useImpactComputed()
      expect(impacts.value).toEqual([])
    })

    it('impacts ref updates reactively when store changes', () => {
      const store = useImpactStore()
      const { impacts } = useImpactComputed()
      expect(impacts.value).toHaveLength(0)
      store.$patch({ impacts: [{ id: 1, name: 'High' }] })
      expect(impacts.value).toHaveLength(1)
    })

    it('returns impactOptions getter ref with initial empty array', () => {
      const { impactOptions } = useImpactComputed()
      expect(impactOptions.value).toEqual([])
    })

    it('impactOptions ref reflects store getter reactively', () => {
      const store = useImpactStore()
      const { impactOptions } = useImpactComputed()
      store.$patch({
        impacts: [
          { id: 1, name: 'High', color: '#f00', default: true },
        ],
      })
      expect(impactOptions.value).toHaveLength(1)
      expect(impactOptions.value[0]).toMatchObject({ key: 1, text: 'High' })
    })

    it('returns both impacts and impactOptions', () => {
      const computed = useImpactComputed()
      expect(computed).toHaveProperty('impacts')
      expect(computed).toHaveProperty('impactOptions')
    })
  })

  describe('useImpactMethods', () => {
    it('exposes fetchImpact function', () => {
      const methods = useImpactMethods()
      expect(typeof methods.fetchImpact).toBe('function')
    })

    it('exposes initImpacts function', () => {
      const methods = useImpactMethods()
      expect(typeof methods.initImpacts).toBe('function')
    })

    it('exposes destroyImpacts function', () => {
      const methods = useImpactMethods()
      expect(typeof methods.destroyImpacts).toBe('function')
    })

    it('destroyImpacts clears the store state', () => {
      const store = useImpactStore()
      store.$patch({ impacts: [{ id: 1 }] })
      const { destroyImpacts } = useImpactMethods()
      destroyImpacts()
      expect(store.impacts).toEqual([])
    })

    it('fetchImpact updates store state', async () => {
      const { fetchImpactsApi } = await import('../api.js')
      fetchImpactsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useImpactStore()
      const { fetchImpact } = useImpactMethods()
      await fetchImpact()
      expect(store.impacts).toHaveLength(2)
    })
  })
})
