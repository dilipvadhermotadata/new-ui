import { storeToRefs } from 'pinia'
import { useImpactStore } from './impactStore'

export const useImpactComputed = () => {
  const store = useImpactStore()
  const { impacts, impactOptions } = storeToRefs(store)
  return {
    impacts,
    impactOptions,
  }
}

export const useImpactMethods = () => {
  const store = useImpactStore()
  return {
    fetchImpact: store.fetch,
    initImpacts: store.init,
    destroyImpacts: store.destroy,
  }
}

export { useImpactStore }
