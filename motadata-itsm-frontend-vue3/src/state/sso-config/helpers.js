import { storeToRefs } from 'pinia'
import { useSsoConfigStore } from './ssoConfigStore'

/**
 * Composable for the ssoConfig store.
 * Provides reactive state and actions.
 */
export const useSsoConfigComputed = () => {
  const store = useSsoConfigStore()
  const { ssoConfig, ssoConfigOptions } = storeToRefs(store)
  return {
    ssoConfig,
    ssoConfigOptions,
  }
}

export const useSsoConfigMethods = () => {
  const store = useSsoConfigStore()
  return {
    fetchSsoConfig: store.fetch,
    destroySsoConfig: store.destroy,
    initSsoConfig: store.init,
  }
}

export { useSsoConfigStore }
