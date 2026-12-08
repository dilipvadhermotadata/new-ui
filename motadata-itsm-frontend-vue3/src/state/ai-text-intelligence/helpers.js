import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useAiTextIntelligenceStore } from './aiTextIntelligenceStore'
import { useLicenseStore } from '@/state/license/licenseStore'
import Constants from '@/constants'

export const useAiTextIntelligenceComputed = (featureName) => {
  const store = useAiTextIntelligenceStore()
  const licenseStore = useLicenseStore()
  const { availableModules } = storeToRefs(licenseStore)

  const hasAiLicense = computed(() => {
    return (availableModules.value || []).indexOf(Constants.AI_TEXT_INTELLIGENCE) >= 0
  })

  if (featureName) {
    return {
      config: computed(() => store.getConfig(featureName)),
      isEnabled: computed(() => store.isEnabled(featureName)),
      isLoading: computed(() => store.isLoading(featureName)),
      hasAiLicense,
    }
  }

  const { configs } = storeToRefs(store)
  return { configs, hasAiLicense }
}

export const useAiTextIntelligenceMethods = () => {
  const store = useAiTextIntelligenceStore()
  return {
    fetchAllAiConfigs: store.fetchAll,
    fetchAiConfig: store.fetch,
    updateAiConfig: store.update,
    destroyAiConfig: store.destroy,
  }
}

export { useAiTextIntelligenceStore }
