import { useAssetTypeLookupStore } from './assetTypeLookupStore'

export function useAssetTypeLookupMethods() {
  const store = useAssetTypeLookupStore()
  return {
    resolveAssetTypes: store.resolveIds,
    invalidateAssetTypeLookup: store.invalidate,
  }
}
