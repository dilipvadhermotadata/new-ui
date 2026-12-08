import { storeToRefs } from 'pinia'
import { useReleaseRiskTypeStore } from './releaseRiskTypeStore'

export const useReleaseRiskTypeComputed = () => {
  const store = useReleaseRiskTypeStore()
  const { releaseReleaseRiskTypes, releaseReleaseRiskTypeOptions, isReleaseRiskTypeLoadedOption } =
    storeToRefs(store)
  return {
    releaseReleaseRiskTypes,
    releaseReleaseRiskTypeOptions,
    isReleaseRiskTypeLoadedOption,
  }
}

export const useReleaseRiskTypeMethods = () => {
  const store = useReleaseRiskTypeStore()
  return {
    fetchReleaseRiskTypes: store.fetch,
    destroyReleaseRiskTypes: store.destroy,
  }
}

export { useReleaseRiskTypeStore }
