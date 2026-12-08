import { storeToRefs } from 'pinia'
import { useOrganizationStore } from './organizationStore'

export const useOrganizationComputed = () => {
  const store = useOrganizationStore()
  const {
    organization,
    defaultTimeZone,
    organizationIsRtl,
    multiTenantEnabled,
    multiTenantEnvironment,
    enabledCurrency,
    productSetupDone,
  } = storeToRefs(store)

  return {
    organization,
    defaultTimeZone,
    organizationIsRtl,
    multiTenantEnabled,
    multiTenantEnvironment,
    enabledCurrency,
    productSetupDone,
  }
}

export const useOrganizationMethods = () => {
  const store = useOrganizationStore()
  return {
    fetchOrganization: store.fetch,
    updateOrganization: store.updateOrganization,
  }
}
