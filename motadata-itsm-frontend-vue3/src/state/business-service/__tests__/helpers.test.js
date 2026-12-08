import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getBusinessServiceApi: vi.fn().mockResolvedValue([]),
}))

import {
  useBusinessServiceComputed,
  useBusinessServiceMethods,
  useBusinessServiceStore,
} from '../helpers.js'

describe('Business Service helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useBusinessServiceComputed', () => {
    it('returns services ref', () => {
      const computed = useBusinessServiceComputed()
      expect(computed).toHaveProperty('services')
    })

    it('returns fetching ref', () => {
      const computed = useBusinessServiceComputed()
      expect(computed).toHaveProperty('fetching')
    })

    it('returns businessServiceOptions ref', () => {
      const computed = useBusinessServiceComputed()
      expect(computed).toHaveProperty('businessServiceOptions')
    })

    it('returns isBusinessServiceLoaded ref', () => {
      const computed = useBusinessServiceComputed()
      expect(computed).toHaveProperty('isBusinessServiceLoaded')
    })

    it('isBusinessServiceLoaded.value is false by default', () => {
      const computed = useBusinessServiceComputed()
      expect(computed.isBusinessServiceLoaded.value).toBe(false)
    })

    it('fetching.value is false by default', () => {
      const computed = useBusinessServiceComputed()
      expect(computed.fetching.value).toBe(false)
    })
  })

  describe('useBusinessServiceMethods', () => {
    it('returns fetchBusinessServices method', () => {
      const methods = useBusinessServiceMethods()
      expect(methods).toHaveProperty('fetchBusinessServices')
      expect(typeof methods.fetchBusinessServices).toBe('function')
    })

    it('returns destroyBusinessServices method', () => {
      const methods = useBusinessServiceMethods()
      expect(methods).toHaveProperty('destroyBusinessServices')
      expect(typeof methods.destroyBusinessServices).toBe('function')
    })

    it('destroyBusinessServices resets the store', () => {
      const store = useBusinessServiceStore()
      store.services = [{ key: 1, id: 1, text: 'Email' }]
      const methods = useBusinessServiceMethods()
      methods.destroyBusinessServices()
      expect(store.services).toEqual([])
    })
  })

  describe('useBusinessServiceStore re-export', () => {
    it('exports useBusinessServiceStore', () => {
      expect(useBusinessServiceStore).toBeDefined()
      expect(typeof useBusinessServiceStore).toBe('function')
    })
  })
})
