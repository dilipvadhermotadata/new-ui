import { storeToRefs } from 'pinia'
import { useCurrencyStore } from './currencyStore'

export const useCurrencyComputed = () => {
  const store = useCurrencyStore()
  const { currencyIds, currencyIdOptions, allCurrencyIdOptions } = storeToRefs(store)
  return {
    currencyIds,
    currencyIdOptions,
    allCurrencyIdOptions,
  }
}

export const useCurrencyMethods = () => {
  const store = useCurrencyStore()
  return {
    fetchCurrency: store.fetch,
    fetchAllCurrency: store.fetchAll,
    destroyCurrency: store.destroy,
  }
}

export { useCurrencyStore }
