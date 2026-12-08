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
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/modules/asset-management/components/prohibited-software-rule/../../api/prohibited-rules-api', () => ({
  getProhibitedRulesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteProhibitedRuleApi: vi.fn(() => Promise.resolve()),
  updateProhibitedRuleApi: vi.fn(() => Promise.resolve({})),
  createProhibitedRuleApi: vi.fn(() => Promise.resolve({})),
  getSupportDataApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
  scanExistingSoftwareApi: vi.fn(() => Promise.resolve()),
}))

import ProhibitedSoftwareRuleContainer from '@/modules/asset-management/components/prohibited-software-rule/prohibited-software-rule-container.vue'

describe('ProhibitedSoftwareRuleContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ProhibitedSoftwareRuleContainer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders floto-crud-container element', () => {
    expect(wrapper.html().toLowerCase()).toContain('flotocrudcontainer')
  })

  it('bulkUpdateErrors starts null', () => {
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('tableColumns contains name and actions', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('actions')
  })
})
