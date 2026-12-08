import { storeToRefs } from 'pinia'
import { useLocationStore, useLocationConfigStore, useLocationLookupStore } from './locationStore'

export const useLocationComputed = () => {
  const store = useLocationStore()
  const { locations, locationOptions } = storeToRefs(store)
  return {
    locations,
    locationOptions,
  }
}

// Composable for Location methods and state
export const useLocationMethods = () => {
  const store = useLocationStore()
  return {
    fetchLocation: store.fetch,
    initLocation: store.init,
    destroyLocation: store.destroy,
    resolveLocations: useLocationLookupStore().resolveIds,
  }
}

export const useLocationConfigComputed = () => {
  const store = useLocationConfigStore()
  const {
    locationConfig,
    reportHierarchy,
    allowedRequestLeafNode,
    allowedProblemLeafNode,
    allowedChangeLeafNode,
    allowedReleaseLeafNode,
  } = storeToRefs(store)

  return {
    locationConfig,
    reportHierarchy,
    requestOnlyLeafNodeSelectable: allowedRequestLeafNode,
    problemOnlyLeafNodeSelectable: allowedProblemLeafNode,
    changeOnlyLeafNodeSelectable: allowedChangeLeafNode,
    releaseOnlyLeafNodeSelectable: allowedReleaseLeafNode,
  }
}

// Composable for LocationConfig methods and state
export const useLocationConfigMethods = () => {
  const store = useLocationConfigStore()
  return {
    locationConfigFetch: store.fetchConfig,
    initLocationConfig: store.init,
    destroyLocationConfig: store.destroy,
  }
}

export { useLocationStore, useLocationConfigStore }
