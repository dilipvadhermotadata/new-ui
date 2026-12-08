// These four stores are already statically imported app-wide (auth.js, App.vue,
// layout, etc.), so a dynamic import() here can't move them into their own chunk —
// it only produced an INEFFECTIVE_DYNAMIC_IMPORT warning. Import them statically.
// page / form / userCache are NOT static elsewhere, so their import() genuinely
// code-splits — keep those dynamic.
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseStore } from '@/state/license/licenseStore'
import { useCiTypeStore } from '@/state/ci-type/ciTypeStore'

/**
 * Dispatch an action to all Pinia stores
 * This is a compatibility layer for migrating from Vuex to Pinia
 * @param {string} actionName - The action to dispatch (e.g., 'destroy', 'reset')
 * @param {Object} options - Options for the dispatch
 * @param {Array} options.exclude - Store names to exclude from the action
 */
export default async function dispatchActionForAllModules(
  actionName,
  { modules = null, modulePrefix = '', flags = {}, exclude = [] } = {}
) {
  const storeImports = {
    page: () => import('@/state/page/pageStore').then((m) => m.usePageStore),
    form: () => import('@/state/form/formStore').then((m) => m.useFormStore),
    preference: () => usePreferenceStore,
    modules: () => useModulesStore,
    license: () => useLicenseStore,
    ciType: () => useCiTypeStore,
    userCache: () => import('@/state/user/userStore').then((m) => m.useUserCacheStore),
    // Tenant-scoped state — must be cleared on logout or the next user on this browser sees
    // the previous tenant's branding/org/MSP config until each store happens to re-fetch.
    branding: () => import('@/state/branding/brandingStore').then((m) => m.useBrandingStore),
    organization: () =>
      import('@/state/organization/organizationStore').then((m) => m.useOrganizationStore),
    mspConfig: () => import('@/state/msp-config/mspConfigStore').then((m) => m.useMspConfigStore),
    userGroup: () => import('@/state/user-group/userGroupStore').then((m) => m.useUserGroupStore),
    // Id-keyed lookup caches. Same reason as above: they hold catalog rows for the
    // logged-in tenant and are never re-fetched until something invalidates them.
    vendor: () => import('@/state/vendor/vendorStore').then((m) => m.useVendorStore),
    product: () => import('@/state/product/productStore').then((m) => m.useProductStore),
    manufacturer: () =>
      import('@/state/manufacturer/manufacturerStore').then((m) => m.useManufacturerStore),
    contract: () => import('@/state/contract/contractStore').then((m) => m.useContractStore),
    packages: () => import('@/state/packages/packagesStore').then((m) => m.usePackagesStore),
    remoteOffice: () =>
      import('@/state/remote-office/remoteOfficeStore').then((m) => m.useRemoteOfficeStore),
    assetGroup: () =>
      import('@/state/asset-group/assetGroupStore').then((m) => m.useAssetGroupStore),
    computerGroup: () =>
      import('@/state/computer-group/computerGroupStore').then((m) => m.useComputerGroupStore),
    locationLookup: () =>
      import('@/state/location/locationStore').then((m) => m.useLocationLookupStore),
    assetTypeLookup: () =>
      import('@/state/asset-type-lookup/assetTypeLookupStore').then(
        (m) => m.useAssetTypeLookupStore
      ),
    ciTypeLookup: () =>
      import('@/state/ci-type-lookup/ciTypeLookupStore').then((m) => m.useCiTypeLookupStore),
    accessScope: () =>
      import('@/state/access-scope/accessScopeStore').then((m) => m.useAccessScopeStore),
    // Add more stores as needed
  }

  const storesToProcess = modules || Object.keys(storeImports)

  for (const storeName of storesToProcess) {
    if (exclude.includes(storeName)) {
      continue
    }

    try {
      // Skip if store doesn't exist
      if (!storeImports[storeName]) {
        continue
      }

      // Dynamically import and use the store
      const useStore = await storeImports[storeName]()
      const store = useStore()

      // Handle different actions
      if (actionName === 'destroy' || actionName === 'reset') {
        // A hand-written destroy() wins over Pinia's auto-generated $reset(): it exists
        // precisely because $reset() is not enough. Branding, for example, also clears its
        // localStorage copy — $reset() would just reload the old tenant's data from there.
        if (typeof store.destroy === 'function') {
          store.destroy()
        } else if (typeof store.$reset === 'function') {
          store.$reset()
        }
      } else if (typeof store[actionName] === 'function') {
        // Call the specific action if it exists
        await store[actionName](flags)
      }
    } catch (error) {
      // Store might not exist or action might not be available
      console.warn(`Could not dispatch ${actionName} to ${storeName}:`, error.message)
    }
  }
}
