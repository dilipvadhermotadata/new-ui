import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/constants', () => ({
  default: {
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
  },
}))

const mockGetAiTextIntelligenceConfigApi = vi.fn().mockResolvedValue({ enabled: false })
const mockGetAiTextIntelligenceAppConfigApi = vi.fn().mockResolvedValue({})
const mockUpdateAiTextIntelligenceConfigApi = vi.fn().mockResolvedValue({ enabled: false })

vi.mock('../api.js', () => ({
  getAiTextIntelligenceConfigApi: (...args) => mockGetAiTextIntelligenceConfigApi(...args),
  getAiTextIntelligenceAppConfigApi: (...args) => mockGetAiTextIntelligenceAppConfigApi(...args),
  updateAiTextIntelligenceConfigApi: (...args) => mockUpdateAiTextIntelligenceConfigApi(...args),
}))

import { useLicenseStore } from '@state/license/licenseStore'
import { useAiTextIntelligenceStore } from '../aiTextIntelligenceStore.js'

function setupWithLicense(modules = ['ai_text_intelligence', 'request']) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useLicenseStore().$patch({ license: { availableModules: modules } })
  return useAiTextIntelligenceStore()
}

describe('useAiTextIntelligenceStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAiTextIntelligenceConfigApi.mockResolvedValue({ enabled: false })
    mockGetAiTextIntelligenceAppConfigApi.mockResolvedValue({})
    mockUpdateAiTextIntelligenceConfigApi.mockResolvedValue({ enabled: false })
    store = setupWithLicense()
  })

  describe('initial state', () => {
    it('has configs as empty object', () => {
      expect(store.configs).toEqual({})
    })

    it('has loadingMap as empty object', () => {
      expect(store.loadingMap).toEqual({})
    })
  })

  describe('getters', () => {
    it('getConfig returns { enabled: false } for unknown feature when license present', () => {
      const config = store.getConfig('summarize')
      expect(config).toEqual({ enabled: false })
    })

    it('getConfig returns stored config when feature exists', () => {
      store.$patch({ configs: { summarize: { enabled: true } } })
      const config = store.getConfig('summarize')
      expect(config).toEqual({ enabled: true })
    })

    it('getConfig returns { enabled: false } when no license', () => {
      const newStore = setupWithLicense([])
      newStore.$patch({ configs: { summarize: { enabled: true } } })
      const config = newStore.getConfig('summarize')
      expect(config).toEqual({ enabled: false })
    })

    it('isEnabled returns false for unknown feature', () => {
      expect(store.isEnabled('summarize')).toBe(false)
    })

    it('isEnabled returns true when config.enabled is true and license present', () => {
      store.$patch({ configs: { summarize: { enabled: true } } })
      expect(store.isEnabled('summarize')).toBe(true)
    })

    it('isEnabled returns false when no license even if config enabled', () => {
      const newStore = setupWithLicense([])
      newStore.$patch({ configs: { summarize: { enabled: true } } })
      expect(newStore.isEnabled('summarize')).toBe(false)
    })

    it('isLoading returns false for unknown feature', () => {
      expect(store.isLoading('summarize')).toBe(false)
    })

    it('isLoading returns true when loadingMap has feature set to true', () => {
      store.$patch({ loadingMap: { summarize: true } })
      expect(store.isLoading('summarize')).toBe(true)
    })
  })

  describe('fetchAll action', () => {
    it('calls getAiTextIntelligenceAppConfigApi when license present', async () => {
      mockGetAiTextIntelligenceAppConfigApi.mockResolvedValueOnce({ summarize: { enabled: true } })
      await store.fetchAll()
      expect(mockGetAiTextIntelligenceAppConfigApi).toHaveBeenCalled()
    })

    it('returns empty object and does not call API when no license', async () => {
      const newStore = setupWithLicense([])
      const result = await newStore.fetchAll()
      expect(mockGetAiTextIntelligenceAppConfigApi).not.toHaveBeenCalled()
      expect(result).toEqual({})
    })

    it('updates configs with all features from API response', async () => {
      mockGetAiTextIntelligenceAppConfigApi.mockResolvedValueOnce({
        summarize: { enabled: true },
        suggest: { enabled: false },
      })
      await store.fetchAll()
      expect(store.configs.summarize).toEqual({ enabled: true })
      expect(store.configs.suggest).toEqual({ enabled: false })
    })

    it('returns the stored configs map', async () => {
      mockGetAiTextIntelligenceAppConfigApi.mockResolvedValueOnce({ summarize: { enabled: true } })
      const result = await store.fetchAll()
      expect(result).toHaveProperty('summarize')
    })
  })

  describe('fetch action', () => {
    it('calls getAiTextIntelligenceConfigApi for specific feature', async () => {
      mockGetAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      await store.fetch('summarize')
      expect(mockGetAiTextIntelligenceConfigApi).toHaveBeenCalledWith('summarize')
    })

    it('stores feature config after fetch', async () => {
      mockGetAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      await store.fetch('summarize')
      expect(store.configs['summarize']).toEqual({ enabled: true })
    })

    it('sets { enabled: false } and does not call API when no license', async () => {
      const newStore = setupWithLicense([])
      const result = await newStore.fetch('summarize')
      expect(mockGetAiTextIntelligenceConfigApi).not.toHaveBeenCalled()
      expect(result).toEqual({ enabled: false })
      expect(newStore.configs['summarize']).toEqual({ enabled: false })
    })

    it('returns the fetched data', async () => {
      mockGetAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      const result = await store.fetch('summarize')
      expect(result).toEqual({ enabled: true })
    })
  })

  describe('update action', () => {
    it('calls updateAiTextIntelligenceConfigApi', async () => {
      mockUpdateAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      await store.update('summarize', { enabled: true })
      expect(mockUpdateAiTextIntelligenceConfigApi).toHaveBeenCalledWith('summarize', { enabled: true })
    })

    it('sets loadingMap[featureName] to true during update', async () => {
      let capturedLoading = false
      mockUpdateAiTextIntelligenceConfigApi.mockImplementationOnce(async () => {
        capturedLoading = store.loadingMap['summarize']
        return { enabled: true }
      })
      await store.update('summarize', { enabled: true })
      expect(capturedLoading).toBe(true)
    })

    it('sets loadingMap[featureName] to false after update', async () => {
      mockUpdateAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      await store.update('summarize', { enabled: true })
      expect(store.loadingMap['summarize']).toBe(false)
    })

    it('sets loadingMap[featureName] to false even when update fails', async () => {
      mockUpdateAiTextIntelligenceConfigApi.mockRejectedValueOnce(new Error('API error'))
      try {
        await store.update('summarize', { enabled: true })
      } catch (_) {
        // expected
      }
      expect(store.loadingMap['summarize']).toBe(false)
    })

    it('updates configs with response', async () => {
      mockUpdateAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: true })
      await store.update('summarize', { enabled: true })
      expect(store.configs['summarize']).toEqual({ enabled: true })
    })

    it('returns the updated config', async () => {
      mockUpdateAiTextIntelligenceConfigApi.mockResolvedValueOnce({ enabled: false })
      const result = await store.update('summarize', { enabled: false })
      expect(result).toEqual({ enabled: false })
    })
  })

  describe('destroy action', () => {
    it('clears specific feature when featureName provided', () => {
      store.$patch({
        configs: { summarize: { enabled: true }, suggest: { enabled: false } },
        loadingMap: { summarize: false },
      })
      store.destroy('summarize')
      expect(store.configs).not.toHaveProperty('summarize')
      expect(store.configs).toHaveProperty('suggest')
    })

    it('clears all configs and loadingMap when no featureName', () => {
      store.$patch({
        configs: { summarize: { enabled: true } },
        loadingMap: { summarize: false },
      })
      store.destroy()
      expect(store.configs).toEqual({})
      expect(store.loadingMap).toEqual({})
    })
  })
})
