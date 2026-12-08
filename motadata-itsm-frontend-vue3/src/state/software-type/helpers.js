import { storeToRefs } from 'pinia'
import { useSoftwareTypeStore } from './softwareTypeStore'

export const useSoftwareTypeComputed = () => {
  const store = useSoftwareTypeStore()
  const { softwareTypes, softwareTypeOptions } = storeToRefs(store)
  return {
    softwareTypes,
    softwareTypeOptions,
  }
}

export const useSoftwareTypeMethods = () => {
  const store = useSoftwareTypeStore()
  return {
    fetchSoftwareType: store.fetch,
    destroySoftwareType: store.destroy,
  }
}
