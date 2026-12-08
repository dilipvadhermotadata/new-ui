import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({ fetchPreferences: vi.fn() })),
}))
vi.mock('@/modules/organization/tenant-prefrences-api.js', () => ({
  getTenantPrefrencesApi: vi.fn(() => Promise.resolve({ assetCiCreationPreference: 'asset' })),
  updateTenantPrefrencesApi: vi.fn(() => Promise.resolve({ assetCiCreationPreference: 'asset' })),
}))
vi.mock('@/modules/asset-management/components/discovery-preference-rule/../../api/discovery-preference-rules-api.js', () => ({
  getDiscoveryPreferenceRulesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteDiscoveryPreferenceRuleApi: vi.fn(() => Promise.resolve()),
  updateDiscoveryPreferenceRuleApi: vi.fn(() => Promise.resolve({})),
  createDiscoveryPreferenceRuleApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))

import DiscoveryPreferenceRuleContainer from '@/modules/asset-management/components/discovery-preference-rule/discovery-preference-rule-container.vue'

describe('DiscoveryPreferenceRuleContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryPreferenceRuleContainer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer as-table', () => {
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.exists()).toBe(true)
  })

  it('formData starts with asset preference', () => {
    expect(wrapper.vm.formData.assetCiCreationPreference).toBe('asset')
  })

  it('tableColumns includes required keys', () => {
    const cols = wrapper.vm.tableColumns.map((c) => c.key)
    expect(cols).toContain('name')
    expect(cols).toContain('actions')
  })

  it('assetCiCreationPreferenceOptions has two options', () => {
    expect(wrapper.vm.assetCiCreationPreferenceOptions.length).toBe(2)
  })

  it('handleShowModal sets showConfirmModal to true', () => {
    wrapper.vm.handleShowModal()
    expect(wrapper.vm.showConfirmModal).toBe(true)
  })
})
