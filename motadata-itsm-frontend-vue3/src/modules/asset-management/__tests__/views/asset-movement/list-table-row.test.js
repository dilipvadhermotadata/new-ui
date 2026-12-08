import { describe, it, expect, vi, beforeEach } from 'vitest'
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
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'movement-view' })),
  })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/components/resource/resource-list-title.vue', () => ({ default: { template: '<div />', name: 'ResourceListTitle' } }))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetTypeOptions: vi.fn(() => []),
}))
vi.mock('@/components/data-picker/asset-movement-type-picker.vue', () => ({ default: { template: '<div />', name: 'AssetMovementTypePicker' } }))
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({ default: { template: '<div />', name: 'VendorPicker' } }))
vi.mock('@/components/table/list-table-custom-field-value.vue', () => ({ default: { template: '<div />', name: 'ListTableCustomFieldValue' } }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))

import ListTableRow from '../../../views/asset-movement/list-table-row.vue'

describe('ListTableRow view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultProps = {
    index: 0,
    columnWidths: [],
    moduleName: 'asset_movement',
    item: { id: 1, name: 'MOV-001' },
    currentCursorPosition: 0,
    selectedItemIds: [],
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    columns: [{ key: 'name' }],
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('getLocationName returns --- for unknown id', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.getLocationName(999)).toBe('---')
  })

  it('getRequesterName returns --- for null', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.getRequesterName(null)).toBe('---')
  })

  it('getRequesterName returns --- for unknown id', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.getRequesterName(999)).toBe('---')
  })
})
