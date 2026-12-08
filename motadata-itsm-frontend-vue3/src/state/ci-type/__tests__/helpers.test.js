import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getCITypeApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('../license', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['cmdb'],
  })),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
  },
}))

import {
  useCiTypeComputed,
  useCiTypeMethods,
  useCiTypeStore,
} from '../helpers.js'

describe('CI Type helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useCiTypeComputed', () => {
    it('returns ciTypes ref', () => {
      const computed = useCiTypeComputed()
      expect(computed).toHaveProperty('ciTypes')
    })

    it('ciTypes.value is empty array by default', () => {
      const computed = useCiTypeComputed()
      expect(computed.ciTypes.value).toEqual([])
    })
  })

  describe('useCiTypeMethods', () => {
    it('returns initCiTypes method', () => {
      const methods = useCiTypeMethods()
      expect(methods).toHaveProperty('initCiTypes')
      expect(typeof methods.initCiTypes).toBe('function')
    })

    it('returns fetchCiTypes method', () => {
      const methods = useCiTypeMethods()
      expect(methods).toHaveProperty('fetchCiTypes')
      expect(typeof methods.fetchCiTypes).toBe('function')
    })

    it('returns destroyCiTypes method', () => {
      const methods = useCiTypeMethods()
      expect(methods).toHaveProperty('destroyCiTypes')
      expect(typeof methods.destroyCiTypes).toBe('function')
    })

    it('destroyCiTypes resets the store', () => {
      const store = useCiTypeStore()
      store.ciTypes = [{ id: 1, name: 'Server' }]
      const methods = useCiTypeMethods()
      methods.destroyCiTypes()
      expect(store.ciTypes).toEqual([])
    })
  })

  describe('useCiTypeStore re-export', () => {
    it('exports useCiTypeStore', () => {
      expect(useCiTypeStore).toBeDefined()
      expect(typeof useCiTypeStore).toBe('function')
    })
  })
})
