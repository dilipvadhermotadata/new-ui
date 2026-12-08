import { storeToRefs } from 'pinia'
import { useFieldMappingStore } from './fieldMappingStore'

export const useFieldMappingComputed = (moduleName) => {
  const store = useFieldMappingStore()
  const { getFieldMapping, requestFieldMapping } = storeToRefs(store)

  if (moduleName) {
    return {
      fieldMapping: store.getFieldMapping(moduleName),
    }
  }

  // Return all computed properties for backward compatibility
  return {
    requestFieldMapping,
  }
}

export const useFieldMappingMethods = () => {
  const store = useFieldMappingStore()
  return {
    fetchFieldMapping: store.fetch,
    requestFieldMappingFetch: store.requestFieldMappingFetch,
    destroyFieldMapping: store.destroy,
  }
}

export { useFieldMappingStore }
