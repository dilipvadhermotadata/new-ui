import { useContractStore } from './contractStore'

export const useContractMethods = () => {
  const store = useContractStore()
  return {
    loadContractPage: store.loadPage,
    resolveContracts: store.resolveIds,
    searchContracts: store.search,
    refreshContracts: store.refresh,
    invalidateContracts: store.invalidate,
  }
}

export { useContractStore }
