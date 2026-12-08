import { storeToRefs } from 'pinia'
import { useReasonTypeStore } from './reasonTypeStore'

export const useReasonTypeComputed = () => {
  const store = useReasonTypeStore()
  const { reasonTypes, reasonTypeOptions, isReasonTypeLoadedOption } = storeToRefs(store)
  return {
    reasonTypes,
    reasonTypeOptions,
    isReasonTypeLoadedOption,
  }
}

export const useReasonTypeMethods = () => {
  const store = useReasonTypeStore()
  return {
    fetchReasonTypes: store.fetch,
    destroyReasonTypes: store.destroy,
  }
}

export { useReasonTypeStore }
