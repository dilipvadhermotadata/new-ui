import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiGovernanceConfigApi: vi.fn().mockResolvedValue({
    enable: true,
    activePortalType: 'both',
  }),
}))

vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['ai_studio'],
  })),
}))

vi.mock('@/constants', () => ({
  default: { AI_STUDIO: 'ai_studio' },
}))

import { useAiGovernanceStore } from '../aiGovernanceStore'

describe('useAiGovernanceStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useAiGovernanceStore()
  })

  describe('initial state', () => {
    it('has disabled AI by default', () => {
      expect(store.config.enable).toBe(false)
    })

    it('has empty activePortalType by default', () => {
      expect(store.config.activePortalType).toBe('')
    })

    it('is not loading initially', () => {
      expect(store.loading).toBe(false)
    })

    it('is not fetched initially', () => {
      expect(store.fetched).toBe(false)
    })
  })

  describe('getters', () => {
    it('isAiEnabled returns false when config.enable is false', () => {
      expect(store.isAiEnabled).toBe(false)
    })

    it('isAiEnabled returns true when config.enable is true', () => {
      store.$patch({ config: { enable: true, activePortalType: '' } })
      expect(store.isAiEnabled).toBe(true)
    })

    it('activePortalType returns empty string when not set', () => {
      expect(store.activePortalType).toBe('')
    })

    it('activePortalType returns the portal type', () => {
      store.$patch({ config: { enable: false, activePortalType: 'technician_portal' } })
      expect(store.activePortalType).toBe('technician_portal')
    })

    describe('canShowAskAi', () => {
      it('returns false when AI is disabled', () => {
        store.$patch({ config: { enable: false, activePortalType: 'both' } })
        expect(store.canShowAskAi(false)).toBe(false)
      })

      it('returns true when activePortalType is "both"', () => {
        store.$patch({ config: { enable: true, activePortalType: 'both' } })
        expect(store.canShowAskAi(false)).toBe(true)
        expect(store.canShowAskAi(true)).toBe(true)
      })

      it('returns true for portal mode when activePortalType is "support_portal"', () => {
        store.$patch({ config: { enable: true, activePortalType: 'support_portal' } })
        expect(store.canShowAskAi(true)).toBe(true)
      })

      it('returns false for technician mode when activePortalType is "support_portal"', () => {
        store.$patch({ config: { enable: true, activePortalType: 'support_portal' } })
        expect(store.canShowAskAi(false)).toBe(false)
      })

      it('returns true for technician mode when activePortalType is "technician_portal"', () => {
        store.$patch({ config: { enable: true, activePortalType: 'technician_portal' } })
        expect(store.canShowAskAi(false)).toBe(true)
      })

      it('returns false for portal mode when activePortalType is "technician_portal"', () => {
        store.$patch({ config: { enable: true, activePortalType: 'technician_portal' } })
        expect(store.canShowAskAi(true)).toBe(false)
      })
    })
  })

  describe('actions', () => {
    it('fetchConfig calls API and updates state', async () => {
      const { getAiGovernanceConfigApi } = await import('@/modules/ai-management/ai-management-api')
      getAiGovernanceConfigApi.mockResolvedValueOnce({
        enable: true,
        activePortalType: 'both',
      })

      await store.fetchConfig()

      expect(store.config.enable).toBe(true)
      expect(store.config.activePortalType).toBe('both')
      expect(store.fetched).toBe(true)
    })

    it('fetchConfig skips API call when already fetched', async () => {
      store.$patch({ fetched: true })
      const { getAiGovernanceConfigApi } = await import('@/modules/ai-management/ai-management-api')

      await store.fetchConfig()

      expect(getAiGovernanceConfigApi).not.toHaveBeenCalled()
    })

    it('fetchConfig forces API call when force=true even if already fetched', async () => {
      store.$patch({ fetched: true })
      const { getAiGovernanceConfigApi } = await import('@/modules/ai-management/ai-management-api')
      getAiGovernanceConfigApi.mockResolvedValueOnce({ enable: false, activePortalType: '' })

      await store.fetchConfig(true)

      expect(getAiGovernanceConfigApi).toHaveBeenCalled()
    })

    it('fetchConfig skips when AI_STUDIO not in availableModules', async () => {
      const { useLicenseStore } = await import('@/state/license/licenseStore')
      useLicenseStore.mockReturnValueOnce({ availableModules: [] })
      const { getAiGovernanceConfigApi } = await import('@/modules/ai-management/ai-management-api')

      await store.fetchConfig()

      expect(getAiGovernanceConfigApi).not.toHaveBeenCalled()
    })

    it('fetchConfig handles API errors gracefully', async () => {
      const { getAiGovernanceConfigApi } = await import('@/modules/ai-management/ai-management-api')
      getAiGovernanceConfigApi.mockRejectedValueOnce(new Error('Network error'))

      await store.fetchConfig()

      expect(store.loading).toBe(false)
    })

    it('setConfig updates config and sets fetched=true', () => {
      const newConfig = { enable: true, activePortalType: 'both' }
      store.setConfig(newConfig)
      expect(store.config).toEqual(newConfig)
      expect(store.fetched).toBe(true)
    })
  })
})
