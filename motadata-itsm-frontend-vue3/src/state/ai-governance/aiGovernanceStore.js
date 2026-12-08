import { defineStore } from 'pinia'
import { getAiGovernanceConfigApi } from '@/modules/ai-management/ai-management-api'
import { useLicenseStore } from '@/state/license/licenseStore'
import constants from '@/constants'

export const useAiGovernanceStore = defineStore('aiGovernance', {
  state: () => ({
    config: {
      enable: false,
      activePortalType: '',
    },
    loading: false,
    fetched: false,
  }),
  getters: {
    isAiEnabled: (state) => !!state.config.enable,
    activePortalType: (state) => state.config.activePortalType || '',

    canShowAskAi: (state) => (portalMode) => {
      if (!state.config.enable) return false

      const activePortal = state.config.activePortalType
      if (activePortal === 'both') return true

      if (portalMode && activePortal === 'support_portal') return true
      if (!portalMode && activePortal === 'technician_portal') return true

      return false
    },
  },
  actions: {
    async fetchConfig(force = false) {
      const licenseStore = useLicenseStore()
      if (!licenseStore.availableModules.includes(constants.AI_STUDIO)) {
        return this.config
      }

      if (this.fetched && !force) return this.config

      this.loading = true
      try {
        const config = await getAiGovernanceConfigApi()
        this.config = config
        this.fetched = true
        return config
      } catch (error) {
        console.error('Failed to fetch AI governance config:', error)
        return this.config
      } finally {
        this.loading = false
      }
    },

    setConfig(config) {
      this.config = config
      this.fetched = true
    },
  },
})
