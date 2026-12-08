import { storeToRefs } from 'pinia'
import { useSourceStore } from './sourceStore'

export const useSourceComputed = () => {
  const store = useSourceStore()
  const { sources, sourceOptions } = storeToRefs(store)
  return {
    sources,
    sourceOptions,
  }
}

export const useSourceMethods = () => {
  const store = useSourceStore()
  return {
    fetchSource: store.fetch,
    destroySource: store.destroy,
    initSource: store.init,
  }
}

export { useSourceStore }
