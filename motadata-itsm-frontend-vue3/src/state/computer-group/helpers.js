import { useComputerGroupStore } from './computerGroupStore'

export const useComputerGroupMethods = () => {
  const store = useComputerGroupStore()
  return {
    loadComputerGroupPage: store.loadPage,
    resolveComputerGroups: store.resolveIds,
    searchComputerGroups: store.search,
    refreshComputerGroups: store.refresh,
    invalidateComputerGroups: store.invalidate,
  }
}

export { useComputerGroupStore }
