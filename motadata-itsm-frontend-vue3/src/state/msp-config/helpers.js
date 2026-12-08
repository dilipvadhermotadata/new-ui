import { storeToRefs } from 'pinia'
import { useMspConfigStore } from './mspConfigStore'

export const useMspConfigComputed = () => {
  const store = useMspConfigStore()
  const { enableMsp } = storeToRefs(store)
  return { enableMsp }
}

export const useMspConfigMethods = () => {
  const store = useMspConfigStore()
  return {
    fetchMspConfigs: store.fetch,
  }
}
