import { storeToRefs } from 'pinia'
import { useDigitalSignatureStore } from './digitalSignatureStore'

export const useDigitalSignatureComputed = () => {
  const store = useDigitalSignatureStore()
  const { providers, providerMap, providerOptions } = storeToRefs(store)
  return {
    providers,
    providerMap,
    providerOptions,
  }
}

export const useDigitalSignatureMethods = () => {
  const store = useDigitalSignatureStore()
  return {
    fetchProviders: store.fetchProviders,
    getProviderName: store.getProviderName,
    destroyDigitalSignature: store.destroy,
    initDigitalSignature: store.init,
  }
}

export { useDigitalSignatureStore }
