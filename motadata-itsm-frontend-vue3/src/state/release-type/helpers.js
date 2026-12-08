import { storeToRefs } from 'pinia'
import { useReleaseTypeStore } from './releaseTypeStore'

export const useReleaseTypeComputed = () => {
  const store = useReleaseTypeStore()
  const { releaseTypes, releaseTypeOptions, isReleaseTypeLoadedOption } = storeToRefs(store)
  return {
    releaseTypes,
    releaseTypeOptions,
    isReleaseTypeLoadedOption,
  }
}

export const useReleaseTypeMethods = () => {
  const store = useReleaseTypeStore()
  return {
    fetchReleaseTypes: store.fetch,
    destroyReleaseTypes: store.destroy,
  }
}

export { useReleaseTypeStore }
