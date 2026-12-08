import { useAssetGroupStore } from './assetGroupStore'

export const useAssetGroupMethods = () => {
  const store = useAssetGroupStore()
  return {
    loadAssetGroupPage: store.loadPage,
    resolveAssetGroups: store.resolveIds,
    searchAssetGroups: store.search,
    refreshAssetGroups: store.refresh,
    invalidateAssetGroups: store.invalidate,
  }
}

export { useAssetGroupStore }
