import { useAiGovernanceStore } from './aiGovernanceStore'
import { storeToRefs } from 'pinia'

export function useAiGovernanceComputed() {
  const store = useAiGovernanceStore()
  const { config, isAiEnabled, activePortalType, canShowAskAi } = storeToRefs(store)

  return {
    aiGovernanceConfig: config,
    isAiEnabled,
    activePortalType,
    canShowAskAi,
  }
}

export function useAiGovernanceMethods() {
  const store = useAiGovernanceStore()

  return {
    fetchAiGovernanceConfig: store.fetchConfig,
    setAiGovernanceConfig: store.setConfig,
  }
}
