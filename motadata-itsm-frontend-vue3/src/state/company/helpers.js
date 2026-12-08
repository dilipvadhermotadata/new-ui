import { storeToRefs } from 'pinia'
import { useCompanyStore } from './companyStore'

export const useCompanyComputed = () => {
  const store = useCompanyStore()
  const { companiesOptions, isCompaniesLoaded, companyOptions } = storeToRefs(store)
  return {
    companiesOptions,
    isCompaniesLoaded,
    companyOptions,
  }
}

export const useCompanyMethods = () => {
  const store = useCompanyStore()
  return {
    fetchCompany: store.fetch,
    initCompany: store.init,
    destroyCompany: store.destroy,
  }
}

export { useCompanyStore }
