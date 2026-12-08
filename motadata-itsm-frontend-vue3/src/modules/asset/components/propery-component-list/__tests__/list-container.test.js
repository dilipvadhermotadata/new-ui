import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

const mockSearchAssetPropertiesApi = vi.fn().mockResolvedValue({
  items: [{ totalSlots: 4, totalFree: 2, totalOccupied: 2, totalSize: 1024 }],
})
const mockSearchSoftwareComponentApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../asset-api', () => ({
  searchAssetPropertiesApi: (...args) => mockSearchAssetPropertiesApi(...args),
  searchSoftwareComponentApi: (...args) => mockSearchSoftwareComponentApi(...args),
}))

vi.mock('../../../helpers/asset', () => ({
  MOBILE_APPLICATION_COMPONENT: 'mobile_application_component',
  SOFTWARE_COMPONENT: 'software_component',
  propertyComponentFieldMap: () => ({
    ram_component: {
      fields: [
        { paramName: 'size', name: 'Size' },
        { paramName: 'slotNumber', name: 'Slot' },
      ],
      canCreate: true,
      maxCreation: 4,
    },
    software_component: {
      fields: [{ paramName: 'name', name: 'Name' }],
      canCreate: true,
    },
    eosl_component: {
      fields: [
        { paramName: 'endOfActiveSupportDate', name: 'EOS' },
        { paramName: 'endOfLifeDate', name: 'EOL' },
        { paramName: 'releaseDate', name: 'Release' },
      ],
      canCreate: true,
    },
    no_edit: {
      fields: [{ paramName: 'val', name: 'Val' }],
      canCreate: true,
      canEdit: false,
    },
  }),
}))

vi.mock('../../../helpers/option-map', () => ({
  activationStatusOptions: () => [],
  osArchitectureOptions: () => [],
  userAccountTypeOptions: () => [],
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))

vi.mock('@/data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => [{ id: 1 }]),
  flattenRecursive: vi.fn(() => [
    { id: 1, name: 'A' },
    { id: 2, name: 'B' },
  ]),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: {
      value: {
        fields: [
          {
            id: 1,
            title: 'Custom1',
            inputType: 'text',
            attributes: { model: 'asset', assetTypeId: '1', assetPropertyType: 'ram_component' },
          },
        ],
      },
    },
  }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [{ id: 1, name: 'AT1' }] },
  }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [{ id: 1 }] },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({
      name: `${mod}-${action}`,
      params: opts?.params,
    })),
  }),
}))

vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, value, opts) => (value ? `${value}_${type}` : null)),
}))

vi.mock('@/filters/bytes', () => ({
  default: vi.fn((v, unit) => `${v}${unit}`),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `dt:${v}`),
}))

vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: ['moduleName', 'searchable', 'fetchFn', 'selectable'],
  },
}))

vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue',
  () => ({
    default: {
      name: 'BoxNode',
      template: '<div><slot name="box-count" /></div>',
      props: ['title', 'shadow', 'count'],
    },
  })
)

vi.mock('@/modules/form/components/fields/custom-as-system.vue', () => ({
  default: { name: 'CustomAsSystemPicker', template: '<div />' },
}))

vi.mock('./property-component-form.vue', () => ({
  default: { name: 'PropertyComponentForm', template: '<div />' },
}))

vi.mock('../property-component-form.vue', () => ({
  default: { name: 'PropertyComponentForm', template: '<div />' },
}))

vi.mock('./property-component-list-item.vue', () => ({
  default: { name: 'PropertyComponentItem', template: '<div />' },
}))

vi.mock('../property-component-list-item.vue', () => ({
  default: { name: 'PropertyComponentItem', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: vi.fn((r) => ({ href: `#/${r.name}` })),
  }),
}))

import ListContainer from '../list-container.vue'

const defaultProps = {
  moduleName: 'asset',
  resourceId: 1,
  resource: { assetTypeId: 1 },
  type: 'ram_component',
  canCreate: true,
  canEdit: true,
  canDelete: true,
}

const factory = (props = {}, mountOptions = {}) =>
  shallowMount(ListContainer, {
    props: { ...defaultProps, ...props },
    ...mountOptions,
  })

// Real FlotoCrudContainer's stub (in tests/setup.js) renders no slots at all,
// so `#no-data` / `#add-controls` need a local stub that renders them to
// assert on the markup those scoped slots produce.
const addControlsStub = (items = []) => ({
  name: 'FlotoCrudContainer',
  template: `<div>
    <slot name="no-data" />
    <slot name="add-controls" :create="mockCreate" :refreshList="mockRefreshList" :items="mockItems" />
  </div>`,
  data() {
    return { mockItems: items, mockCreate: () => {}, mockRefreshList: () => {} }
  },
})

describe('ListContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const w = factory()
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('parentModuleName returns ASSET when moduleName !== cmdb', () => {
    const w = factory({ moduleName: 'asset' })
    expect(w.vm.$.setupState.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns CMDB when moduleName === cmdb', () => {
    const w = factory({ moduleName: 'cmdb' })
    expect(w.vm.$.setupState.parentModuleName).toBe('cmdb')
  })

  it('fieldDetails returns mapped data for type', () => {
    const w = factory()
    expect(w.vm.$.setupState.fieldDetails).toBeDefined()
    expect(w.vm.$.setupState.fieldDetails.fields.length).toBe(2)
  })

  it('fieldDetails filters EOS/EOL fields for CMDB', () => {
    const w = factory({ moduleName: 'cmdb', type: 'eosl_component' })
    const fd = w.vm.$.setupState.fieldDetails
    expect(fd.fields.find((f) => f.paramName === 'endOfActiveSupportDate')).toBeUndefined()
    expect(fd.fields.find((f) => f.paramName === 'endOfLifeDate')).toBeUndefined()
  })

  it('tableColumns includes fields from fieldDetails', () => {
    const w = factory()
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('size')
  })

  it('tableColumns adds actions column when hasActions', () => {
    const w = factory({ hasActions: true })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions false', () => {
    const w = factory({ hasActions: false })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('enableCreateButton returns false when no canCreate', () => {
    const w = factory({ canCreate: false })
    expect(w.vm.$.setupState.enableCreateButton([])).toBe(false)
  })

  it('enableCreateButton respects maxCreation limit', () => {
    const w = factory({ type: 'ram_component', canCreate: true })
    const items = [{}, {}, {}, {}]
    expect(w.vm.$.setupState.enableCreateButton(items)).toBe(false)
  })

  it('enableCreateButton true when under maxCreation', () => {
    const w = factory({ type: 'ram_component', canCreate: true })
    expect(w.vm.$.setupState.enableCreateButton([])).toBe(true)
  })

  it('handleCreate opens software drawer for SOFTWARE_COMPONENT', () => {
    const w = factory({ type: 'software_component' })
    const cb = vi.fn()
    w.vm.$.setupState.handleCreate(cb)
    expect(w.vm.$.setupState.showSoftwareSelectionDrawer).toBe(true)
    expect(cb).not.toHaveBeenCalled()
  })

  it('handleCreate calls callback for other types', () => {
    const w = factory({ type: 'ram_component' })
    const cb = vi.fn()
    w.vm.$.setupState.handleCreate(cb)
    expect(cb).toHaveBeenCalled()
  })

  it('hideDrawer resets state', () => {
    const w = factory()
    w.vm.$.setupState.showSoftwareSelectionDrawer = true
    w.vm.$.setupState.selectedSoftwares = [{ id: 1 }]
    w.vm.$.setupState.hideDrawer()
    expect(w.vm.$.setupState.showSoftwareSelectionDrawer).toBe(false)
    expect(w.vm.$.setupState.selectedSoftwares).toEqual([])
  })

  it('setSelectedSoftwares stores selected items', () => {
    const w = factory()
    w.vm.$.setupState.setSelectedSoftwares([{ id: 1 }, { id: 2 }])
    expect(w.vm.$.setupState.selectedSoftwares).toHaveLength(2)
  })

  it('fetchData throws when no fetchFn provided', () => {
    const w = factory({ fetchFn: undefined })
    expect(() => w.vm.$.setupState.fetchData(10, 0)).toThrow()
  })

  it('fetchData calls fetchFn when provided', () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const w = factory({ fetchFn })
    w.vm.$.setupState.fetchData(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('deleteData calls deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const w = factory({ deleteFn })
    await w.vm.$.setupState.deleteData({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith(1)
  })

  it('deleteData throws when canDelete with no deleteFn', () => {
    const w = factory({ deleteFn: undefined, canDelete: true })
    expect(() => w.vm.$.setupState.deleteData({ id: 1 })).toThrow()
  })

  it('updateData calls updateFn', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const w = factory({ updateFn })
    await w.vm.$.setupState.updateData({ id: 1 })
    expect(updateFn).toHaveBeenCalled()
  })

  it('updateData throws when canEdit with no updateFn', () => {
    const w = factory({ updateFn: undefined, canEdit: true })
    expect(() => w.vm.$.setupState.updateData({ id: 1 })).toThrow()
  })

  it('createData calls createFn', async () => {
    const createFn = vi.fn().mockResolvedValue({})
    const w = factory({ createFn })
    await w.vm.$.setupState.createData({ id: 1 })
    expect(createFn).toHaveBeenCalled()
  })

  it('createData throws when canCreate with no createFn', () => {
    const w = factory({ createFn: undefined, canCreate: true })
    expect(() => w.vm.$.setupState.createData({ id: 1 })).toThrow()
  })

  it('getAllcoatedSlotData populates ramSlotData', async () => {
    const w = factory()
    await w.vm.$.setupState.getAllcoatedSlotData()
    expect(w.vm.$.setupState.ramSlotData).toBeDefined()
  })

  it('refresh calls listRef.refresh', () => {
    const w = factory()
    const refresh = vi.fn()
    w.vm.$.setupState.listRef = { refresh }
    w.vm.$.setupState.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh is safe when listRef is null', () => {
    const w = factory()
    w.vm.$.setupState.listRef = null
    expect(() => w.vm.$.setupState.refresh()).not.toThrow()
  })

  it('getSoftwareComponent calls searchSoftwareComponentApi', () => {
    const w = factory()
    w.vm.$.setupState.getSoftwareComponent(null, { quals: [] }, 10, 0)
    expect(mockSearchSoftwareComponentApi).toHaveBeenCalled()
  })

  it('handleAddSoftwares calls createData and refresh', async () => {
    const createFn = vi.fn().mockResolvedValue({})
    const w = factory({ createFn })
    w.vm.$.setupState.selectedSoftwares = [{ id: 1 }, { id: 2 }]
    w.vm.$.setupState.listRef = { refresh: vi.fn() }
    await w.vm.$.setupState.handleAddSoftwares()
    expect(createFn).toHaveBeenCalledWith([1, 2])
  })

  it('convertBytes uses bytes filter', () => {
    const w = factory()
    const result = w.vm.$.setupState.convertBytes(1024, 'gb')
    expect(result).toBe('1024gb')
  })

  it('enableEditButton returns canEdit by default', () => {
    const w = factory({ canEdit: true })
    expect(w.vm.$.setupState.enableEditButton).toBe(true)
  })

  it('enableEditButton false when fieldDetails canEdit is false', () => {
    const w = factory({ type: 'no_edit', canEdit: true })
    expect(w.vm.$.setupState.enableEditButton).toBe(false)
  })

  it('getCustomFieldValue resolves dependent value', () => {
    const w = factory()
    const result = w.vm.$.setupState.getCustomFieldValue(
      { fieldType: 'dependent', tree: [], key: '1' },
      { fieldValueDetails: { 1: 1 } }
    )
    expect(result).toBe('A')
  })

  it('getCustomFieldValue returns dashes when no value', () => {
    const w = factory()
    const result = w.vm.$.setupState.getCustomFieldValue(
      { fieldType: 'text', attributes: {}, key: 'k' },
      { fieldValueDetails: {} }
    )
    expect(result).toBe('---')
  })

  it('getCustomFieldValue returns converted value', () => {
    const w = factory()
    const result = w.vm.$.setupState.getCustomFieldValue(
      { fieldType: 'text', attributes: {}, key: 'k' },
      { fieldValueDetails: { k: 'val' } }
    )
    expect(result).toBe('val_text')
  })

  it('selectedAssetTypes returns list when typeId set', () => {
    const w = factory({ resource: { assetTypeId: 1 } })
    expect(w.vm.$.setupState.selectedAssetTypes.list).toBeTruthy()
  })

  it('selectedAssetTypes returns empty list when no typeId', () => {
    const w = factory({ resource: {} })
    expect(w.vm.$.setupState.selectedAssetTypes).toEqual({ list: [] })
  })

  it('availableCustomFieldForAssetType returns empty when no typeId', () => {
    const w = factory({ resource: {} })
    expect(w.vm.$.setupState.availableCustomFieldForAssetType).toEqual([])
  })

  it('customFields filters by model and propertyType', () => {
    const w = factory({ type: 'ram_component' })
    expect(Array.isArray(w.vm.$.setupState.customFields)).toBe(true)
  })

  it('forwards @items-received from FlotoCrudContainer as items-change', () => {
    const w = factory()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    const payload = { items: [{ id: 1 }], total: 1 }
    crud.vm.$emit('items-received', payload)
    expect(w.emitted('items-change')).toBeTruthy()
    expect(w.emitted('items-change')[0]).toEqual([payload])
  })

  // The crud container only reports items on fetch, so the section header's
  // count and "+" would otherwise lag until the list was refetched.
  it('reports the grown list as soon as an item is created', async () => {
    const createFn = vi.fn().mockResolvedValue({ id: 2 })
    const w = factory({ createFn })
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [{ id: 1 }])
    await w.vm.$.setupState.createData({ name: 'x' })
    expect(w.emitted('items-change').at(-1)).toEqual([[{ id: 1 }, { id: 2 }]])
  })

  it('reports the shrunk list as soon as an item is deleted', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const w = factory({ deleteFn })
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [{ id: 1 }])
    await w.vm.$.setupState.deleteData({ id: 1 })
    expect(w.emitted('items-change').at(-1)).toEqual([[]])
  })

  it('exposes showCreateForm which opens the software drawer for software components', () => {
    const w = factory({ type: 'software_component' })
    w.vm.showCreateForm()
    expect(w.vm.$.setupState.showSoftwareSelectionDrawer).toBe(true)
  })

  it('exposes showCreateForm which delegates to listRef.showCreateForm for other types', () => {
    const w = factory({ type: 'ram_component' })
    const listShowCreateForm = vi.fn()
    w.vm.$.setupState.listRef = { showCreateForm: listShowCreateForm }
    w.vm.showCreateForm()
    expect(listShowCreateForm).toHaveBeenCalled()
  })

  it('hides the add-controls row when headerless is true, even when creatable and searchable', () => {
    const w = factory(
      { type: 'ram_component', headerless: true, searchable: true },
      { global: { stubs: { FlotoCrudContainer: addControlsStub([{ id: 1 }]) } } }
    )
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(false)
  })

  it('shows the add-controls row when headerless is false and searchable', () => {
    const w = factory(
      { type: 'ram_component', headerless: false, searchable: true },
      { global: { stubs: { FlotoCrudContainer: addControlsStub([{ id: 1 }]) } } }
    )
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('empty-state actions slot shows the add button when creatable and editable', () => {
    const w = factory(
      { type: 'ram_component', canCreate: true, canEdit: true },
      {
        global: {
          stubs: {
            DetailEmptyState: { template: '<div class="des-stub"><slot name="actions" /></div>' },
            FlotoCrudContainer: addControlsStub([]),
          },
        },
      }
    )
    expect(w.find('.des-stub').text()).toContain('add_type')
  })

  it('empty-state actions slot is hidden when not editable', () => {
    const w = factory(
      { type: 'ram_component', canCreate: true, canEdit: false },
      {
        global: {
          stubs: {
            DetailEmptyState: { template: '<div class="des-stub"><slot name="actions" /></div>' },
            FlotoCrudContainer: addControlsStub([]),
          },
        },
      }
    )
    expect(w.find('.des-stub').text()).not.toContain('add_type')
  })

  it('empty-state actions slot is hidden when not creatable', () => {
    const w = factory(
      { type: 'ram_component', canCreate: false, canEdit: true },
      {
        global: {
          stubs: {
            DetailEmptyState: { template: '<div class="des-stub"><slot name="actions" /></div>' },
            FlotoCrudContainer: addControlsStub([]),
          },
        },
      }
    )
    expect(w.find('.des-stub').text()).not.toContain('add_type')
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — both bindings live inside FlotoCrudContainer named slots
// (#add-controls for the search box, the #manufacturerId column slot for the
// per-row picker), which the global stub does not render.
// ---------------------------------------------------------------------------
describe('ListContainer — v-model bindings', () => {
  const crudStub = {
    name: 'FlotoCrudContainer',
    template:
      '<div class="stub-FlotoCrudContainer">' +
      '<slot name="add-controls" :create="() => {}" :refreshList="refreshList" :items="items" />' +
      '<slot name="manufacturerId" :item="items[0]" />' +
      '</div>',
    props: ['items'],
    setup: (props, { attrs }) => ({ refreshList: attrs.refreshList || (() => {}) }),
  }

  const mountWithSlots = (props = {}, items = [{ id: 1, manufacturerId: 77 }]) =>
    shallowMount(ListContainer, {
      props: {
        moduleName: 'asset',
        resourceId: 1,
        resource: { assetTypeId: 1 },
        type: 'ram_component',
        canCreate: true,
        canEdit: true,
        canDelete: true,
        ...props,
      },
      global: {
        stubs: { FlotoCrudContainer: { ...crudStub, props: { items: { default: () => items } } } },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders the search MInput only when searchable is set', () => {
    expect(mountWithSlots({ searchable: false }).findComponent({ name: 'MInput' }).exists()).toBe(
      false
    )
    expect(mountWithSlots({ searchable: true }).findComponent({ name: 'MInput' }).exists()).toBe(
      true
    )
  })

  it('starts with an empty searchTerm bound to the MInput', () => {
    const w = mountWithSlots({ searchable: true })
    expect(w.vm.$.setupState.searchTerm).toBe('')
    expect(w.findComponent({ name: 'MInput' }).attributes('modelvalue')).toBe('')
  })

  it('updates searchTerm when the search MInput emits update:modelValue', async () => {
    const w = mountWithSlots({ searchable: true })
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'kingston')
    expect(w.vm.$.setupState.searchTerm).toBe('kingston')
  })

  it('reflects the typed search term back onto the MInput', async () => {
    const w = mountWithSlots({ searchable: true })
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'kingston')
    expect(w.findComponent({ name: 'MInput' }).attributes('modelvalue')).toBe('kingston')
  })

  it('passes the row manufacturerId to ManufacturerPicker as modelValue', () => {
    const w = mountWithSlots({ asTable: true })
    expect(w.findComponent({ name: 'ManufacturerPicker' }).props('modelValue')).toBe(77)
  })

  it('writes back to the row when ManufacturerPicker emits update:modelValue', async () => {
    const items = [{ id: 1, manufacturerId: 77 }]
    const w = mountWithSlots({ asTable: true }, items)
    await w.findComponent({ name: 'ManufacturerPicker' }).vm.$emit('update:modelValue', 88)
    expect(items[0].manufacturerId).toBe(88)
  })

  it('omits ManufacturerPicker for a row with no manufacturerId', () => {
    const w = mountWithSlots({ asTable: true }, [{ id: 2 }])
    expect(w.findComponent({ name: 'ManufacturerPicker' }).exists()).toBe(false)
  })

  describe('edit-form scope props', () => {
    it('narrows the edit fields with formFieldFilter and leaves the view fields whole', () => {
      const w = factory({
        type: 'eosl_component',
        formFieldFilter: (f) => f.paramName === 'releaseDate',
      })
      const { editFieldDetails, fieldDetails } = w.vm.$.setupState
      expect(editFieldDetails.fields.map((f) => f.paramName)).toEqual(['releaseDate'])
      expect(fieldDetails.fields).toHaveLength(3)
    })

    it('keeps every field in the edit form without a filter', () => {
      const w = factory({ type: 'eosl_component' })
      expect(w.vm.$.setupState.editFieldDetails).toBe(w.vm.$.setupState.fieldDetails)
    })
  })
})

describe('ListContainer — lastLoginDate column', () => {
  const mountRow = (item) =>
    shallowMount(ListContainer, {
      props: {
        moduleName: 'asset',
        resourceId: 1,
        resource: { assetTypeId: 1 },
        type: 'user_component',
        asTable: true,
      },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<table><tr class="stub-row"><slot name="lastLoginDate" :item="item" /></tr></table>',
            setup: () => ({ item }),
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('formats the epoch through the datetime filter instead of showing raw millis', () => {
    const w = mountRow({ id: 1, lastLoginDate: 1766996775000 })
    expect(w.find('.stub-row td').text()).toBe('dt:1766996775000')
  })
})

// ---------------------------------------------------------------------------
// #toolbar-actions gating — the slot is always truthy once a caller passes it,
// so the row must stay collapsed while the tab has no rows to act on.
// ---------------------------------------------------------------------------
describe('ListContainer — toolbar-actions slot', () => {
  const crudStub = (items) => ({
    name: 'FlotoCrudContainer',
    template:
      '<div class="stub-FlotoCrudContainer">' +
      '<slot name="add-controls" :create="() => {}" :refreshList="() => {}" :items="items" />' +
      '</div>',
    props: { items: { default: () => items } },
  })

  const mountWithToolbar = (items, { withSlot = true } = {}) =>
    shallowMount(ListContainer, {
      props: {
        moduleName: 'asset',
        resourceId: 1,
        resource: { assetTypeId: 1 },
        type: 'user_component',
        canCreate: false,
        canEdit: false,
        canDelete: false,
        searchable: false,
      },
      slots: withSlot ? { 'toolbar-actions': '<div class="toolbar-marker" />' } : {},
      global: { stubs: { FlotoCrudContainer: crudStub(items) } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders the slot content when the tab has rows', () => {
    const w = mountWithToolbar([{ id: 1 }])
    expect(w.find('.toolbar-marker').exists()).toBe(true)
  })

  it('renders no toolbar row at all when the tab is empty', () => {
    const w = mountWithToolbar([])
    expect(w.find('.toolbar-marker').exists()).toBe(false)
    expect(w.findAllComponents({ name: 'MRow' })).toHaveLength(0)
  })

  it('hasToolbarActions is false without the slot, whatever the row count', () => {
    const w = mountWithToolbar([{ id: 1 }], { withSlot: false })
    expect(w.vm.$.setupState.hasToolbarActions([{ id: 1 }])).toBe(false)
    expect(w.findAllComponents({ name: 'MRow' })).toHaveLength(0)
  })
})
