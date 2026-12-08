import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: vi.fn(() => ({ href: '/test' })) }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
  }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [] },
  }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [] },
  }),
}))

vi.mock('@/data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
  flattenRecursive: vi.fn(() => []),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/filters/bytes', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) => String(val || '')),
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn((m) => (m === 'cmdb' ? 'ci' : 'asset')),
}))

vi.mock('../../asset-api', () => ({
  searchAssetPropertiesApi: vi.fn().mockResolvedValue({ items: [{}], total: 1 }),
  searchSoftwareComponentApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('../../helpers/asset', () => ({
  SOFTWARE_COMPONENT: 'software_component',
  MOBILE_APPLICATION_COMPONENT: 'mobile_application_component',
  propertyComponentFieldMap: () => ({
    ram_component: {
      fields: [{ paramName: 'name', name: 'Name', inputType: 'text', key: 'name' }],
      canCreate: true,
      canEdit: true,
      maxCreation: null,
    },
    software_component: {
      fields: [],
      canCreate: true,
      canEdit: false,
    },
  }),
}))

vi.mock('../../helpers/option-map', () => ({
  userAccountTypeOptions: () => [{ key: 'admin', text: 'Admin' }],
  activationStatusOptions: () => [{ key: 'active', text: 'Active' }],
  osArchitectureOptions: () => [{ key: 'x64', text: 'x64' }],
}))

vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetList', template: '<div />' },
}))

vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue',
  () => ({
    default: { name: 'BoxNode', template: '<div />' },
  })
)

vi.mock('@/modules/form/components/fields/custom-as-system.vue', () => ({
  default: { name: 'CustomAsSystemPicker', template: '<div />' },
}))

vi.mock('./property-component-form.vue', () => ({
  default: { name: 'PropertyComponentForm', template: '<div />' },
}))

vi.mock('./property-component-list-item.vue', () => ({
  default: { name: 'PropertyComponentItem', template: '<div />' },
}))

vi.mock('../../components/propery-component-list/property-component-form.vue', () => ({
  default: { name: 'PropertyComponentForm', template: '<div />' },
}))

vi.mock('../../components/propery-component-list/property-component-list-item.vue', () => ({
  default: { name: 'PropertyComponentItem', template: '<div />' },
}))

import ListContainer from '../../components/propery-component-list/list-container.vue'

describe('ListContainer', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    resourceId: 10,
    resource: { id: 10, assetTypeId: 1 },
    type: 'ram_component',
    fetchFn: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    deleteFn: vi.fn().mockResolvedValue({}),
    createFn: vi.fn().mockResolvedValue({}),
    updateFn: vi.fn().mockResolvedValue({}),
  }

  const createWrapper = (props = {}) =>
    shallowMount(ListContainer, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(ListContainer.name).toBe('ListContainer')
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('parentModuleName returns asset when moduleName is not CMDB', () => {
    const wrapper = createWrapper({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns cmdb when moduleName is cmdb', () => {
    const wrapper = createWrapper({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('cmdb')
  })

  it('searchTerm defaults to empty string', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })

  it('showSoftwareSelectionDrawer defaults to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.showSoftwareSelectionDrawer).toBe(false)
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = createWrapper({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns does NOT include actions when hasActions is false', () => {
    const wrapper = createWrapper({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('enableEditButton returns false when fieldDetails has canEdit=false', () => {
    const wrapper = createWrapper({ type: 'software_component' })
    const state = wrapper.vm.$.setupState
    // software_component has canEdit: false in mock
    expect(state.enableEditButton).toBe(false)
  })

  it('enableEditButton returns canEdit prop when fieldDetails has no canEdit=false', () => {
    const wrapper = createWrapper({ type: 'ram_component', canEdit: true })
    const state = wrapper.vm.$.setupState
    expect(state.enableEditButton).toBe(true)
  })

  it('handleCreate opens software drawer for software_component', () => {
    const wrapper = createWrapper({ type: 'software_component' })
    const state = wrapper.vm.$.setupState
    state.handleCreate(vi.fn())
    expect(state.showSoftwareSelectionDrawer).toBe(true)
  })

  it('handleCreate calls createCallback for non-software type', () => {
    const wrapper = createWrapper({ type: 'ram_component' })
    const state = wrapper.vm.$.setupState
    const cb = vi.fn()
    state.handleCreate(cb)
    expect(cb).toHaveBeenCalled()
  })

  it('hideDrawer clears selectedSoftwares and hides drawer', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.showSoftwareSelectionDrawer = true
    state.selectedSoftwares = [{ id: 1 }]
    state.hideDrawer()
    expect(state.showSoftwareSelectionDrawer).toBe(false)
    expect(state.selectedSoftwares).toHaveLength(0)
  })

  it('setSelectedSoftwares sets the selectedSoftwares array', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.setSelectedSoftwares([{ id: 5 }, { id: 6 }])
    expect(state.selectedSoftwares).toHaveLength(2)
  })

  it('fetchData calls fetchFn with searchTerm', () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper({ fetchFn })
    const state = wrapper.vm.$.setupState
    state.fetchData(10, 0)
    expect(fetchFn).toHaveBeenCalledWith({ name: '' }, 10, 0)
  })

  it('fetchData throws error when no fetchFn provided', () => {
    const wrapper = createWrapper({ fetchFn: undefined })
    const state = wrapper.vm.$.setupState
    expect(() => state.fetchData(10, 0)).toThrow('fetch function is missing')
  })

  it('enableCreateButton returns false when canCreate is false', () => {
    const wrapper = createWrapper({ canCreate: false })
    const state = wrapper.vm.$.setupState
    expect(state.enableCreateButton([])).toBe(false)
  })

  it('enableCreateButton returns true when canCreate true, canCreate on fieldDetails true, no max', () => {
    const wrapper = createWrapper({ type: 'ram_component', canCreate: true })
    const state = wrapper.vm.$.setupState
    expect(state.enableCreateButton([])).toBe(true)
  })
})
