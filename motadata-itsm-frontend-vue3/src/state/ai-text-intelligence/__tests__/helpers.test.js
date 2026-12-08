import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/constants', () => ({
  default: {
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
  },
}))

vi.mock('../api.js', () => ({
  getAiTextIntelligenceConfigApi: vi.fn().mockResolvedValue({ enabled: false }),
  getAiTextIntelligenceAppConfigApi: vi.fn().mockResolvedValue({}),
  updateAiTextIntelligenceConfigApi: vi.fn().mockResolvedValue({ enabled: false }),
}))

import { useLicenseStore } from '@state/license/licenseStore'
import { useAiTextIntelligenceComputed, useAiTextIntelligenceMethods } from '../helpers.js'
import { useAiTextIntelligenceStore } from '../aiTextIntelligenceStore.js'

function setupWithLicense(modules = ['ai_text_intelligence', 'request']) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useLicenseStore().$patch({ license: { availableModules: modules } })
}

describe('AI Text Intelligence Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setupWithLicense()
  })

  describe('useAiTextIntelligenceComputed', () => {
    describe('without featureName', () => {
      it('configs ref is reactive to store changes', () => {
        const store = useAiTextIntelligenceStore()
        const { configs } = useAiTextIntelligenceComputed()
        expect(configs.value).toEqual({})
        store.$patch({ configs: { summarize: { enabled: true } } })
        expect(configs.value).toEqual({ summarize: { enabled: true } })
      })

      it('hasAiLicense is true when license includes ai_text_intelligence', () => {
        const { hasAiLicense } = useAiTextIntelligenceComputed()
        expect(hasAiLicense.value).toBe(true)
      })

      it('hasAiLicense is false when license does not include ai_text_intelligence', () => {
        setupWithLicense(['request'])
        const { hasAiLicense } = useAiTextIntelligenceComputed()
        expect(hasAiLicense.value).toBe(false)
      })

      it('returns configs and hasAiLicense when no featureName', () => {
        const result = useAiTextIntelligenceComputed()
        expect(result).toHaveProperty('configs')
        expect(result).toHaveProperty('hasAiLicense')
      })
    })

    describe('with featureName', () => {
      it('returns config, isEnabled, isLoading, and hasAiLicense', () => {
        const result = useAiTextIntelligenceComputed('summarize')
        expect(result).toHaveProperty('config')
        expect(result).toHaveProperty('isEnabled')
        expect(result).toHaveProperty('isLoading')
        expect(result).toHaveProperty('hasAiLicense')
      })

      it('config computed reflects store getConfig for the feature', () => {
        const store = useAiTextIntelligenceStore()
        store.$patch({ configs: { summarize: { enabled: true } } })
        const { config } = useAiTextIntelligenceComputed('summarize')
        expect(config.value).toEqual({ enabled: true })
      })

      it('isEnabled computed reflects store isEnabled for the feature', () => {
        const store = useAiTextIntelligenceStore()
        const { isEnabled } = useAiTextIntelligenceComputed('summarize')
        expect(isEnabled.value).toBe(false)
        store.$patch({ configs: { summarize: { enabled: true } } })
        expect(isEnabled.value).toBe(true)
      })

      it('isLoading computed reflects store loadingMap for the feature', () => {
        const store = useAiTextIntelligenceStore()
        const { isLoading } = useAiTextIntelligenceComputed('summarize')
        expect(isLoading.value).toBe(false)
        store.$patch({ loadingMap: { summarize: true } })
        expect(isLoading.value).toBe(true)
      })
    })
  })

  describe('useAiTextIntelligenceMethods', () => {
    it('exposes fetchAllAiConfigs function', () => {
      const methods = useAiTextIntelligenceMethods()
      expect(typeof methods.fetchAllAiConfigs).toBe('function')
    })

    it('exposes fetchAiConfig function', () => {
      const methods = useAiTextIntelligenceMethods()
      expect(typeof methods.fetchAiConfig).toBe('function')
    })

    it('exposes updateAiConfig function', () => {
      const methods = useAiTextIntelligenceMethods()
      expect(typeof methods.updateAiConfig).toBe('function')
    })

    it('exposes destroyAiConfig function', () => {
      const methods = useAiTextIntelligenceMethods()
      expect(typeof methods.destroyAiConfig).toBe('function')
    })

    it('destroyAiConfig clears all configs', () => {
      const store = useAiTextIntelligenceStore()
      store.$patch({ configs: { summarize: { enabled: true } } })
      const { destroyAiConfig } = useAiTextIntelligenceMethods()
      destroyAiConfig()
      expect(store.configs).toEqual({})
    })

    it('destroyAiConfig clears specific feature config', () => {
      const store = useAiTextIntelligenceStore()
      store.$patch({
        configs: { summarize: { enabled: true }, suggest: { enabled: false } },
      })
      const { destroyAiConfig } = useAiTextIntelligenceMethods()
      destroyAiConfig('summarize')
      expect(store.configs).not.toHaveProperty('summarize')
      expect(store.configs).toHaveProperty('suggest')
    })

    it('fetchAllAiConfigs calls getAiTextIntelligenceAppConfigApi', async () => {
      const { getAiTextIntelligenceAppConfigApi } = await import('../api.js')
      getAiTextIntelligenceAppConfigApi.mockResolvedValueOnce({ summarize: { enabled: true } })
      const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()
      await fetchAllAiConfigs()
      expect(getAiTextIntelligenceAppConfigApi).toHaveBeenCalled()
    })

    it('fetchAiConfig calls getAiTextIntelligenceConfigApi with feature name', async () => {
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      getAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      const { fetchAiConfig } = useAiTextIntelligenceMethods()
      await fetchAiConfig('summarize')
      expect(getAiTextIntelligenceConfigApi).toHaveBeenCalledWith('summarize')
    })
  })
})
