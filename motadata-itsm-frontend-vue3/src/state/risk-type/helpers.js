import { storeToRefs } from 'pinia'
import { useRiskTypeStore } from './riskTypeStore'

export const useRiskTypeComputed = () => {
  const store = useRiskTypeStore()
  const { riskTypes, riskTypeOptions, isRiskTypeLoadedOption } = storeToRefs(store)
  return {
    riskTypes,
    riskTypeOptions,
    isRiskTypeLoadedOption,
  }
}

export const useRiskTypeMethods = () => {
  const store = useRiskTypeStore()
  return {
    fetchRiskTypes: store.fetch,
    destroyRiskTypes: store.destroy,
  }
}

export { useRiskTypeStore }
