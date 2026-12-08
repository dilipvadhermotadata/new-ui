import { storeToRefs } from 'pinia'
import { useContractTypeStore } from './contractTypeStore'

export const useContractTypeComputed = () => {
  const store = useContractTypeStore()
  const { contractTypes, contractTypeOptions } = storeToRefs(store)
  return {
    contractTypes,
    contractTypeOptions,
  }
}

export const useContractTypeMethods = () => {
  const store = useContractTypeStore()
  return {
    fetchContractTypes: store.fetch,
    destroyContractTypes: store.destroy,
  }
}

export { useContractTypeStore }
