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
vi.mock('@/constants', () => ({ default: { SOFTWARE_NORMALIZATION: 'software_normalization' } }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn(() => 'ago') }))
vi.mock('@/modules/asset-management/components/software-normalization-rule/../../api/software-normalization-rule-api', () => ({
  getSoftwareNormalizationRulesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteSoftwareNormalizationRuleApi: vi.fn(() => Promise.resolve()),
  updateSoftwareNormalizationRuleApi: vi.fn(() => Promise.resolve({})),
  createSoftwareNormalizationRuleApi: vi.fn(() => Promise.resolve({})),
  runNowApi: vi.fn(() => Promise.resolve()),
  bulkUpdateSoftwareNormalizationRuleApi: vi.fn(() => Promise.resolve()),
  getScheduleApi: vi.fn(() => Promise.resolve({ jobStatus: 'idle', lastRunTime: null })),
}))

import SoftwareNormalizationRuleContainer from '@/modules/asset-management/components/software-normalization-rule/software-normalization-rule-container.vue'

describe('SoftwareNormalizationRuleContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SoftwareNormalizationRuleContainer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer as-table', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('tableColumns includes name and enabled', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('enabled')
  })

  it('applyCriteria calls refreshList', () => {
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [] }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })
})
