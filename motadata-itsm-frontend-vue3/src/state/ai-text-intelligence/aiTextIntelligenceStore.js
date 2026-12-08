import { defineStore } from 'pinia'
import { computed } from 'vue'
import {
  getAiTextIntelligenceConfigApi,
  getAiTextIntelligenceAppConfigApi,
  updateAiTextIntelligenceConfigApi,
} from './api'
import { useLicenseStore } from '@/state/license/licenseStore'
import { storeToRefs } from 'pinia'
import Constants from '@/constants'

function useAiTextIntelligenceLicense() {
  const licenseStore = useLicenseStore()
  const { availableModules } = storeToRefs(licenseStore)

  return computed(() => {
    return (availableModules.value || []).indexOf(Constants.AI_TEXT_INTELLIGENCE) >= 0
  })
}

export const useAiTextIntelligenceStore = defineStore('aiTextIntelligence', {
  state: () => ({
    configs: {}, // { [featureName]: { enabled, ... } }
    loadingMap: {}, // { [featureName]: boolean }
  }),
  getters: {
    getConfig: (state) => {
      const hasLicense = useAiTextIntelligenceLicense()

      return (featureName) => {
        if (!hasLicense.value) {
          return { enabled: false }
        }
        return state.configs[featureName] || { enabled: false }
      }
    },

    isEnabled: (state) => {
      const hasLicense = useAiTextIntelligenceLicense()

      return (featureName) => {
        if (!hasLicense.value) {
          return false
        }
        return !!state.configs[featureName]?.enabled
      }
    },

    isLoading: (state) => (featureName) => !!state.loadingMap[featureName],
  },
  actions: {
    async fetchAll() {
      const hasLicense = useAiTextIntelligenceLicense()

      if (!hasLicense.value) {
        return {}
      }

      const map = await getAiTextIntelligenceAppConfigApi()
      const next = {}
      Object.keys(map || {}).forEach((name) => {
        next[name] = Object.freeze(map[name])
      })
      this.configs = next
      return next
    },

    async fetch(featureName) {
      const hasLicense = useAiTextIntelligenceLicense()

      if (!hasLicense.value) {
        this.configs[featureName] = { enabled: false }
        return { enabled: false }
      }

      const data = await getAiTextIntelligenceConfigApi(featureName)
      this.configs[featureName] = Object.freeze(data)
      return data
    },

    async update(featureName, payload) {
      this.loadingMap[featureName] = true
      try {
        const updated = await updateAiTextIntelligenceConfigApi(featureName, payload)
        this.configs[featureName] = Object.freeze(updated)
        return updated
      } finally {
        this.loadingMap[featureName] = false
      }
    },

    destroy(featureName) {
      if (featureName) {
        if (this.configs[featureName]) delete this.configs[featureName]
        if (this.loadingMap[featureName]) delete this.loadingMap[featureName]
      } else {
        this.configs = {}
        this.loadingMap = {}
      }
    },
  },
})
