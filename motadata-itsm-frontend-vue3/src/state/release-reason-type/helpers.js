import { storeToRefs } from 'pinia'
import { useReleaseReasonTypeStore } from './releaseReasonTypeStore'

export const useReleaseReasonTypeComputed = () => {
  const store = useReleaseReasonTypeStore()
  const { releaseReasonTypes, releaseReasonTypeOptions, isReleaseReasonTypeLoadedOption } =
    storeToRefs(store)
  return {
    releaseReasonTypes,
    releaseReasonTypeOptions,
    isReleaseReasonTypeLoadedOption,
  }
}

export const useReleaseReasonTypeMethods = () => {
  const store = useReleaseReasonTypeStore()
  return {
    fetchReleaseReasonTypes: store.fetch,
    destroyReleaseReasonTypes: store.destroy,
  }
}

export { useReleaseReasonTypeStore }
