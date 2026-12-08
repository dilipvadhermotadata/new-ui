import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/utils/arr', () => ({
  searchList: (list, term, key) =>
    list.filter((item) => item[key]?.toLowerCase().includes(term.toLowerCase())),
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: {
    ARROW_DOWN: 'ArrowDown',
    ARROW_UP: 'ArrowUp',
    ENTER: 'Enter',
  },
}))

vi.mock('@/components/tree-picker/multiple-trigger.vue', () => ({
  default: { name: 'MultipleTrigger', template: '<div />' },
}))

// === ServiceCatalogPicker ===
vi.mock('@modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'SC-1', categoryId: 10 },
        { id: 2, name: 'SC-2', categoryId: 20 },
      ],
    })
  ),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryComputed: () => ({
    getCategoriesByModule: {
      get value() {
        return (mod) => [
          { id: 10, name: 'Category A' },
          { id: 20, name: 'Category B' },
        ]
      },
    },
  }),
  useCategoryMethods: () => ({
    fetchCategories: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@/components/DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div class="dropdown-trigger"><slot /></div>',
    props: [
      'toggle',
      'asInput',
      'textOnly',
      'allowClear',
      'disabled',
      'selectedItem',
      'placeholder',
      'isOpen',
      'title',
    ],
    emits: ['reset', 'click'],
  },
}))

// === AssetPickerDrawer ===
vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: () => ({ href: '/test' }),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
  },
}))

vi.mock('@modules/asset/asset-api', () => ({
  getApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Asset1', displayName: 'A1' })),
  searchSoftwareAssetsWithoutOSApi: vi.fn(() => Promise.resolve({ items: [] })),
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetSelectionList', template: '<div />' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: () => ({ name: 'test' }),
  }),
}))

import ServiceCatalogPicker from '@components/data-picker/service-catalog-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'

import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'

describe('ServiceCatalogPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ServiceCatalogPicker).exists()).toBe(true)
  })

  it('loads service catalogs on mount', async () => {
    const wrapper = mount(ServiceCatalogPicker)
    await flushPromises()
    expect(getServiceCatalogsApi).toHaveBeenCalled()
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'SC-1' })
  })

  it('groups options by category name', async () => {
    const wrapper = mount(ServiceCatalogPicker)
    await flushPromises()
    const grouped = wrapper.vm.$.setupState.groupedOptions
    expect(Object.keys(grouped)).toContain('Category A')
    expect(Object.keys(grouped)).toContain('Category B')
  })

  it('handleChange emits update:modelValue and change for single', async () => {
    const wrapper = mount(ServiceCatalogPicker)
    await flushPromises()
    wrapper.vm.$.setupState.handleChange(1)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
    expect(wrapper.emitted('change')[0]).toEqual([1])
  })

  it('handleChange uses unassignedValue for falsy single value', async () => {
    const wrapper = mount(ServiceCatalogPicker)
    await flushPromises()
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
    expect(wrapper.emitted('change')[0]).toEqual([0])
  })

  it('has unassignedValue of 0', () => {
    expect(mount(ServiceCatalogPicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

describe('AssetPickerDrawer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(AssetPickerDrawer).exists()).toBe(true)
  })

  it('starts with drawer hidden', () => {
    const wrapper = mount(AssetPickerDrawer)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleReset emits 0 for both events and clears valueItem', () => {
    const wrapper = mount(AssetPickerDrawer)
    wrapper.vm.$.setupState.handleReset()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
    expect(wrapper.emitted('change')[0]).toEqual([0])
    expect(wrapper.vm.$.setupState.valueItem).toBeNull()
  })

  it('excludeItemsById returns modelValue in array', () => {
    const wrapper = mount(AssetPickerDrawer, {
      props: { modelValue: 42 },
    })
    expect(wrapper.vm.$.setupState.excludeItemsById).toEqual([42])
  })

  it('excludeItemsById returns empty when no modelValue', () => {
    const wrapper = mount(AssetPickerDrawer)
    expect(wrapper.vm.$.setupState.excludeItemsById).toEqual([])
  })

  it('handleTriggerClick does nothing when disabled', () => {
    const wrapper = mount(AssetPickerDrawer, { props: { disabled: true } })
    wrapper.vm.$.setupState.handleTriggerClick()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleTriggerClick does nothing when no moduleName', () => {
    const wrapper = mount(AssetPickerDrawer)
    wrapper.vm.$.setupState.handleTriggerClick()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('setSelectedItems updates selectedItems', () => {
    const wrapper = mount(AssetPickerDrawer)
    wrapper.vm.$.setupState.setSelectedItems([{ id: 1 }])
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([{ id: 1 }])
  })
})
