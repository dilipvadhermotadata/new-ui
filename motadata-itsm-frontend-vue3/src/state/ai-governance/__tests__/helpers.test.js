import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiGovernanceConfigApi: vi.fn().mockResolvedValue({ enable: false, activePortalType: '' }),
}))

vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['ai_studio'],
  })),
}))

vi.mock('@/constants', () => ({
  default: { AI_STUDIO: 'ai_studio' },
}))

import { useAiGovernanceComputed, useAiGovernanceMethods } from '../helpers'
import { useAiGovernanceStore } from '../aiGovernanceStore'

describe('AI Governance Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useAiGovernanceComputed', () => {
    it('returns reactive aiGovernanceConfig ref', () => {
      const store = useAiGovernanceStore()
      const { aiGovernanceConfig } = useAiGovernanceComputed()
      expect(aiGovernanceConfig.value.enable).toBe(false)
      store.$patch({ config: { enable: true, activePortalType: 'both' } })
      expect(aiGovernanceConfig.value.enable).toBe(true)
    })

    it('returns reactive isAiEnabled ref', () => {
      const store = useAiGovernanceStore()
      const { isAiEnabled } = useAiGovernanceComputed()
      expect(isAiEnabled.value).toBe(false)
      store.$patch({ config: { enable: true, activePortalType: '' } })
      expect(isAiEnabled.value).toBe(true)
    })

    it('returns activePortalType ref', () => {
      const { activePortalType } = useAiGovernanceComputed()
      expect(activePortalType.value).toBe('')
    })

    it('returns canShowAskAi ref', () => {
      const { canShowAskAi } = useAiGovernanceComputed()
      expect(typeof canShowAskAi.value).toBe('function')
    })
  })

  describe('useAiGovernanceMethods', () => {
    it('exposes fetchAiGovernanceConfig function', () => {
      const { fetchAiGovernanceConfig } = useAiGovernanceMethods()
      expect(typeof fetchAiGovernanceConfig).toBe('function')
    })

    it('exposes setAiGovernanceConfig function', () => {
      const { setAiGovernanceConfig } = useAiGovernanceMethods()
      expect(typeof setAiGovernanceConfig).toBe('function')
    })

    it('setAiGovernanceConfig updates the store', () => {
      const store = useAiGovernanceStore()
      const { setAiGovernanceConfig } = useAiGovernanceMethods()
      setAiGovernanceConfig({ enable: true, activePortalType: 'both' })
      expect(store.config.enable).toBe(true)
    })
  })
})
