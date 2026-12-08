import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Create mock store functions
const mockReset = vi.fn()
const mockDestroy = vi.fn()
const mockInit = vi.fn()
const mockCustomAction = vi.fn()

// Has BOTH destroy and $reset — since the fix, destroy() must win over $reset() when both exist.
const mockStore = {
  $reset: mockReset,
  destroy: mockDestroy,
  init: mockInit,
  customAction: mockCustomAction,
}

// Mock the dynamic imports used inside the function
vi.mock('@/state/page/pageStore', () => ({
  usePageStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/ci-type/ciTypeStore', () => ({
  useCiTypeStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/user/userStore', () => ({
  useUserCacheStore: vi.fn(() => mockStore),
}))

// Tenant-scoped stores added by the TFS-46134 fix — must be wired into storeImports so
// logout actually clears them, instead of falling through to a real (unmocked) import.
const mockUseBrandingStore = vi.fn(() => mockStore)
const mockUseOrganizationStore = vi.fn(() => mockStore)
const mockUseMspConfigStore = vi.fn(() => mockStore)

vi.mock('@/state/branding/brandingStore', () => ({
  useBrandingStore: (...args) => mockUseBrandingStore(...args),
}))

vi.mock('@/state/organization/organizationStore', () => ({
  useOrganizationStore: (...args) => mockUseOrganizationStore(...args),
}))

vi.mock('@/state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: (...args) => mockUseMspConfigStore(...args),
}))

// Lookup-cache stores cleared on logout. Unmocked, a full run imports each real store
// and its dependency tree, which is slow enough to time out under load.
vi.mock('@/state/user-group/userGroupStore', () => ({
  useUserGroupStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/vendor/vendorStore', () => ({
  useVendorStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/product/productStore', () => ({
  useProductStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/manufacturer/manufacturerStore', () => ({
  useManufacturerStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/contract/contractStore', () => ({
  useContractStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/packages/packagesStore', () => ({
  usePackagesStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/remote-office/remoteOfficeStore', () => ({
  useRemoteOfficeStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/asset-group/assetGroupStore', () => ({
  useAssetGroupStore: vi.fn(() => mockStore),
}))

vi.mock('@/state/computer-group/computerGroupStore', () => ({
  useComputerGroupStore: vi.fn(() => mockStore),
}))

import dispatchActionForAllModules from '../dispatch-action-for-all-modules'

const ALL_STORES = [
  'page',
  'form',
  'preference',
  'modules',
  'license',
  'ciType',
  'userCache',
  'branding',
  'organization',
  'mspConfig',
  'userGroup',
  'vendor',
  'product',
  'manufacturer',
  'contract',
  'packages',
  'remoteOffice',
  'assetGroup',
  'computerGroup',
]

describe('dispatchActionForAllModules', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('prefers destroy() over $reset() when a store has both, for action "reset" (TFS-46134)', async () => {
    await dispatchActionForAllModules('reset', { modules: ['page'] })
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockReset).not.toHaveBeenCalled()
  })

  it('prefers destroy() over $reset() when a store has both, for action "destroy" (TFS-46134)', async () => {
    await dispatchActionForAllModules('destroy', { modules: ['page'] })
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockReset).not.toHaveBeenCalled()
  })

  it('falls back to $reset() when a store has no destroy method', async () => {
    const resetOnlyStore = { $reset: vi.fn() }
    vi.mocked((await import('@/state/page/pageStore')).usePageStore).mockReturnValueOnce(
      resetOnlyStore
    )

    await dispatchActionForAllModules('reset', { modules: ['page'] })

    expect(resetOnlyStore.$reset).toHaveBeenCalled()
  })

  it('excludes specified stores', async () => {
    await dispatchActionForAllModules('reset', {
      exclude: ['page', 'form'],
    })
    // Still runs for non-excluded stores
    expect(mockDestroy).toHaveBeenCalled()
  })

  it('calls specific action when available on store', async () => {
    await dispatchActionForAllModules('init')
    expect(mockInit).toHaveBeenCalled()
  })

  it('processes only specified modules without error', async () => {
    await expect(
      dispatchActionForAllModules('reset', {
        modules: ['page'],
      })
    ).resolves.toBeUndefined()
  })

  it('silently skips stores that do not exist', async () => {
    await expect(
      dispatchActionForAllModules('reset', {
        modules: ['nonExistentStore'],
      })
    ).resolves.toBeUndefined()
  })

  it('handles empty modules array', async () => {
    await expect(dispatchActionForAllModules('reset', { modules: [] })).resolves.toBeUndefined()
  })

  it('does not throw when store action is not available', async () => {
    await expect(dispatchActionForAllModules('nonExistentAction')).resolves.toBeUndefined()
  })

  it('passes flags to store action', async () => {
    const flags = { refresh: true }
    await dispatchActionForAllModules('init', { flags })
    expect(mockInit).toHaveBeenCalledWith(flags)
  })

  it('uses all stores when modules option is null', async () => {
    await dispatchActionForAllModules('reset', { modules: null })
    // destroy() should be called multiple times (once per store, since every mocked store has it)
    expect(mockDestroy.mock.calls.length).toBeGreaterThan(1)
  })

  it('excludes all stores when all are excluded', async () => {
    await dispatchActionForAllModules('reset', { exclude: ALL_STORES })
    expect(mockDestroy).not.toHaveBeenCalled()
    expect(mockReset).not.toHaveBeenCalled()
  })

  it('handles destroy action without throwing', async () => {
    // destroy action should not throw regardless of store methods available
    await expect(
      dispatchActionForAllModules('destroy', { modules: ['page'] })
    ).resolves.toBeUndefined()
  })

  it('handles modulePrefix option without error', async () => {
    await expect(
      dispatchActionForAllModules('reset', { modulePrefix: 'admin' })
    ).resolves.toBeUndefined()
  })

  describe('tenant-scoped stores cleared on logout (TFS-46134)', () => {
    it('includes branding in the default store set so it is destroyed on logout', async () => {
      await dispatchActionForAllModules('destroy', { modules: null })
      expect(mockUseBrandingStore).toHaveBeenCalled()
    })

    it('includes organization in the default store set so it is destroyed on logout', async () => {
      await dispatchActionForAllModules('destroy', { modules: null })
      expect(mockUseOrganizationStore).toHaveBeenCalled()
    })

    it('includes mspConfig in the default store set so it is destroyed on logout', async () => {
      await dispatchActionForAllModules('destroy', { modules: null })
      expect(mockUseMspConfigStore).toHaveBeenCalled()
    })
  })
})
