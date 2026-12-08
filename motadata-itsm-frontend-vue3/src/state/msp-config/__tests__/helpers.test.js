import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getMspApi: vi.fn().mockResolvedValue({}),
}))

import { useMspConfigComputed, useMspConfigMethods } from '../helpers.js'
import { useMspConfigStore } from '../mspConfigStore.js'

describe('MSP Config Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useMspConfigComputed', () => {
    it('enableMsp ref is reactive to store changes', () => {
      const store = useMspConfigStore()
      const { enableMsp } = useMspConfigComputed()
      expect(enableMsp.value).toBeUndefined()
      store.$patch({ config: { enableMsp: true } })
      expect(enableMsp.value).toBe(true)
    })

    it('enableMsp ref reflects false value', () => {
      const store = useMspConfigStore()
      const { enableMsp } = useMspConfigComputed()
      store.$patch({ config: { enableMsp: false } })
      expect(enableMsp.value).toBe(false)
    })

    it('exposes enableMsp property', () => {
      const computed = useMspConfigComputed()
      expect(computed).toHaveProperty('enableMsp')
    })
  })

  describe('useMspConfigMethods', () => {
    it('exposes fetchMspConfigs function', () => {
      const methods = useMspConfigMethods()
      expect(typeof methods.fetchMspConfigs).toBe('function')
    })

    it('fetchMspConfigs calls getMspApi', async () => {
      const { getMspApi } = await import('../api.js')
      getMspApi.mockResolvedValueOnce({ enableMsp: true })
      const { fetchMspConfigs } = useMspConfigMethods()
      await fetchMspConfigs()
      expect(getMspApi).toHaveBeenCalled()
    })

    it('fetchMspConfigs updates store config', async () => {
      const { getMspApi } = await import('../api.js')
      getMspApi.mockResolvedValueOnce({ enableMsp: true })
      const store = useMspConfigStore()
      const { fetchMspConfigs } = useMspConfigMethods()
      await fetchMspConfigs()
      expect(store.config).toEqual({ enableMsp: true })
    })
  })
})
