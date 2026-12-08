import { storeToRefs } from 'pinia'
import { useSoftwareLicenseTypeStore } from './softwareLicenseTypeStore'

export const useSoftwareLicenseTypeComputed = () => {
  const store = useSoftwareLicenseTypeStore()
  const { softwareLicenseTypes, softwareLicenseTypeOptions } = storeToRefs(store)
  return {
    softwareLicenseTypes,
    softwareLicenseTypeOptions,
  }
}

export const useSoftwareLicenseTypeMethods = () => {
  const store = useSoftwareLicenseTypeStore()
  return {
    fetchSoftwareLicenseType: store.fetch,
    destroySoftwareLicenseType: store.destroy,
  }
}
