import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { assetCustomRulesApi, updateAssetCustomRulesApi, getModuleRoute } = vi.hoisted(() => ({
  assetCustomRulesApi: vi.fn().mockResolvedValue({
    updateHardwareComponent: true,
    updateSoftwareComponent: false,
    updateUser: true,
    askApprovalForHardwareAsset: false,
    askApprovalForNonITAsset: true,
  }),
  updateAssetCustomRulesApi: vi.fn().mockResolvedValue({}),
  getModuleRoute: vi.fn((mod) => ({ name: mod })),
}))

vi.mock('../../custom-rules-api', () => ({
  assetCustomRulesApi,
  updateAssetCustomRulesApi,
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

const allowedModules = ref([])
const availableModules = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

const { fetchCustomRules } = vi.hoisted(() => ({
  fetchCustomRules: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules }),
}))

import AssetCustomRule from '../asset-custom-rule.vue'

const mountComponent = (props = {}) =>
  shallowMount(AssetCustomRule, {
    props: { status: 'manual', moduleName: 'asset', ...props },
  })

describe('components/asset-custom-rule.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    allowedModules.value = ['admin.asset_management']
    availableModules.value = ['asset', 'cmdb']
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('calls assetCustomRulesApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(assetCustomRulesApi).toHaveBeenCalledTimes(1)
  })

  it('seeds formData from API response and clears loading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    expect(ss.formData).toEqual({
      updateHardwareComponent: true,
      updateSoftwareComponent: false,
      updateUser: true,
      askApprovalForHardwareAsset: false,
      askApprovalForNonITAsset: true,
    })
    expect(ss.loading).toBe(false)
  })

  it('updateRules sends formData through updateAssetCustomRulesApi and toggles processing', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.formData.updateHardwareComponent = false

    const promise = ss.updateRules()
    expect(ss.processing).toBe(true)
    expect(updateAssetCustomRulesApi).toHaveBeenCalledWith(
      expect.objectContaining({ updateHardwareComponent: false })
    )
    await promise
    expect(ss.processing).toBe(false)
  })

  it('exposes hasAssetModule = true when license includes ASSET', async () => {
    availableModules.value = ['asset', 'cmdb']
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('exposes hasAssetModule = false when license excludes ASSET', async () => {
    availableModules.value = ['cmdb']
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(false)
  })

  it('exposes hasCmdbModule = true when license includes CMDB', async () => {
    availableModules.value = ['cmdb']
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.hasCmdbModule).toBe(true)
  })

  it('processing becomes false even when updateAssetCustomRulesApi rejects', async () => {
    updateAssetCustomRulesApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    await ss.updateRules().catch(() => {})
    expect(ss.processing).toBe(false)
  })

  it('updateRules force-refreshes the custom-rules store cache after save', async () => {
    // Asset custom rules have no socket invalidation; the cached store must be
    // force-refreshed after save or the asset-update flow uses stale rules.
    const wrapper = mountComponent({ moduleName: 'asset' })
    await flushPromises()
    await wrapper.vm.$.setupState.updateRules()
    expect(fetchCustomRules).toHaveBeenCalledWith('asset', { force: true })
  })

  it('does not refresh the cache when the save API rejects', async () => {
    updateAssetCustomRulesApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.vm.$.setupState.updateRules().catch(() => {})
    expect(fetchCustomRules).not.toHaveBeenCalled()
  })
})
