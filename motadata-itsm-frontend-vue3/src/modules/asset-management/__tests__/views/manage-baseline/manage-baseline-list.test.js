import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/constants', () => ({ default: { BASELINE: 'baseline' } }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))
vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { template: '<div />', name: 'AssetTypeIcon' },
}))
vi.mock('@/components/data-picker/baseline-status-picker.vue', () => ({
  default: { template: '<div />', name: 'BaselineStatusPicker' },
}))
vi.mock(
  '../../api/manage-baseline-api',
  () => ({
    getManageBaselineApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    createManageBaselineApi: vi.fn(() => Promise.resolve({})),
    deleteManageBaselineApi: vi.fn(() => Promise.resolve()),
    updateManageBaselineApi: vi.fn(() => Promise.resolve({})),
    bulkUpdateBaselineApi: vi.fn(() => Promise.resolve([])),
  }),
  { virtual: true }
)
vi.mock(
  './variance-detection-drawer.vue',
  () => ({ default: { template: '<div />', name: 'VarianceDetectionDrawer' } }),
  { virtual: true }
)

import ManageBaselineList from '../../../views/manage-baseline/manage-baseline-list.vue'

describe('ManageBaselineList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ManageBaselineList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isDragging starts as false', () => {
    const wrapper = shallowMount(ManageBaselineList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.isDragging).toBe(false)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(ManageBaselineList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('status')
    expect(keys).toContain('actions')
  })

  it('applyCriteria updates searchCriterias', () => {
    const wrapper = shallowMount(ManageBaselineList, {
      global: { plugins: [createPinia()] },
    })
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ q: 1 }] }, refreshList)
    expect(wrapper.vm.searchCriterias.quals).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })
})
