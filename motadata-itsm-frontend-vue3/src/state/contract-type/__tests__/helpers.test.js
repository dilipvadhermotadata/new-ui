import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getContractTypeApi: vi.fn().mockResolvedValue([]),
}))

import {
  useContractTypeComputed,
  useContractTypeMethods,
  useContractTypeStore,
} from '../helpers.js'

describe('Contract Type helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useContractTypeComputed', () => {
    it('returns contractTypes ref', () => {
      const computed = useContractTypeComputed()
      expect(computed).toHaveProperty('contractTypes')
    })

    it('returns contractTypeOptions ref', () => {
      const computed = useContractTypeComputed()
      expect(computed).toHaveProperty('contractTypeOptions')
    })

    it('contractTypes.value is empty array by default', () => {
      const computed = useContractTypeComputed()
      expect(computed.contractTypes.value).toEqual([])
    })

    it('contractTypeOptions.value is empty array by default', () => {
      const computed = useContractTypeComputed()
      expect(computed.contractTypeOptions.value).toEqual([])
    })
  })

  describe('useContractTypeMethods', () => {
    it('returns fetchContractTypes method', () => {
      const methods = useContractTypeMethods()
      expect(methods).toHaveProperty('fetchContractTypes')
      expect(typeof methods.fetchContractTypes).toBe('function')
    })

    it('returns destroyContractTypes method', () => {
      const methods = useContractTypeMethods()
      expect(methods).toHaveProperty('destroyContractTypes')
      expect(typeof methods.destroyContractTypes).toBe('function')
    })

    it('destroyContractTypes resets the store', () => {
      const store = useContractTypeStore()
      store.contractTypes = [{ key: 1, text: 'AMC' }]
      const methods = useContractTypeMethods()
      methods.destroyContractTypes()
      expect(store.contractTypes).toEqual([])
    })
  })

  describe('useContractTypeStore re-export', () => {
    it('exports useContractTypeStore', () => {
      expect(useContractTypeStore).toBeDefined()
      expect(typeof useContractTypeStore).toBe('function')
    })
  })
})
