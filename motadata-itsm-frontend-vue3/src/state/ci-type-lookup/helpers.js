import { useCiTypeLookupStore } from './ciTypeLookupStore'

export function useCiTypeLookupMethods() {
  const store = useCiTypeLookupStore()
  return {
    resolveCiTypes: store.resolveIds,
    invalidateCiTypeLookup: store.invalidate,
  }
}
