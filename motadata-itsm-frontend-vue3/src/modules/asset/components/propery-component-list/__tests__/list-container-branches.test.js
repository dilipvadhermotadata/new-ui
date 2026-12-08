import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h as vh, nextTick } from 'vue'

const h = vi.hoisted(() => ({
  fields: [],
  slotArgs: {},
  resolveThrows: false,
  routes: [],
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => {
    const f = (k, p) => (p ? `${k}|${Object.values(p).join(',')}` : k)
    return { t: f, tc: f, __t: (k) => `__${k}`, __tc: (k) => `__${k}` }
  },
}))

const mockSearchProps = vi.fn()
const mockSearchSoftware = vi.fn()
vi.mock('../../../asset-api', () => ({
  searchAssetPropertiesApi: (...a) => mockSearchProps(...a),
  searchSoftwareComponentApi: (...a) => mockSearchSoftware(...a),
}))

vi.mock('../../../helpers/asset', () => ({
  MOBILE_APPLICATION_COMPONENT: 'mobile_application_component',
  SOFTWARE_COMPONENT: 'software_component',
  propertyComponentFieldMap: () => ({
    ram_component: {
      fields: [
        { paramName: 'size', name: 'Size' },
        { paramName: 'slot', name: 'Slot', columnKey: 'slotKey' },
        { paramName: 'noName' },
      ],
      canCreate: true,
      maxCreation: 2,
    },
    software_component: { fields: [{ paramName: 'softwareName', name: 'Name' }], canCreate: true },
    mobile_application_component: {
      fields: [{ paramName: 'appName', name: 'App' }],
      canCreate: true,
    },
    unlimited: { fields: [{ paramName: 'v', name: 'V' }], canCreate: true },
    locked: { fields: [], canCreate: false },
    no_edit: { fields: [{ paramName: 'v', name: 'V' }], canCreate: true, canEdit: false },
    eosl: {
      fields: [
        { paramName: 'endOfActiveSupportDate', name: 'EOS' },
        { paramName: 'endOfLifeDate', name: 'EOL' },
        { paramName: 'release', name: 'Release' },
      ],
    },
    no_fields: {},
  }),
}))
vi.mock('../../../helpers/option-map', () => ({
  activationStatusOptions: () => [{ key: 'full', text: 'Full License' }],
  osArchitectureOptions: () => [{ key: 'x64', text: '64 bit' }],
  userAccountTypeOptions: () => [{ key: 'admin', text: 'Administrator' }],
}))
vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: (m) => (m === 'cmdb' ? 'ci' : 'asset'),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: {
      get value() {
        return { fields: h.fields }
      },
    },
  }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [{ id: 1, name: 'Root', children: [{ id: 11, name: 'Leaf' }] }] },
  }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [{ id: 50, name: 'CiRoot', children: [{ id: 51, name: 'CiLeaf' }] }] },
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (mod, action, opts) => {
      const route = { name: `${mod}-${action}`, params: opts?.params }
      h.routes.push(route)
      return route
    },
  }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: (r) => {
      if (h.resolveThrows) throw new Error('no route')
      return { href: `#/${r.name}/${r.params.id}/${r.params.ciType || r.params.assetType}` }
    },
  }),
}))
vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, value, opts) =>
    value ? `${type}:${value}:${opts?.unit || ''}` : ''
  ),
}))
vi.mock('@/filters/bytes', () => ({ default: vi.fn((v, unit) => `${v}${unit}`) }))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v, _a, withTitle) => `dt:${v}:${withTitle}`),
}))
vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
  },
}))
vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', props: ['modelValue'], template: '<div />' },
}))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['moduleName', 'fetchFn'],
    emits: ['selection-change'],
    template: '<div />',
  },
}))
vi.mock('@/modules/form/components/fields/custom-as-system.vue', () => ({
  default: {
    name: 'CustomAsSystemPicker',
    props: ['modelValue', 'fieldReferenceType'],
    template: '<div />',
  },
}))
vi.mock('../property-component-form.vue', () => ({
  default: {
    name: 'PropertyComponentForm',
    props: ['fieldDetails', 'customFields', 'formData', 'type'],
    template: '<div />',
  },
}))
vi.mock('../property-component-list-item.vue', () => ({
  default: {
    name: 'PropertyComponentItem',
    props: ['item', 'canEdit', 'canDelete', 'customFields', 'type'],
    emits: ['edit', 'remove', 'update'],
    template: '<div />',
  },
}))
vi.mock('../software-card-item.vue', () => ({
  default: {
    name: 'SoftwareCardItem',
    props: ['item', 'link', 'canEdit', 'canDelete'],
    emits: ['edit', 'remove'],
    template: '<div />',
  },
}))
vi.mock('@components/entity-card-grid.vue', () => ({
  default: {
    name: 'EntityCardGrid',
    props: ['items'],
    template: '<div><slot v-for="i in items" :item="i" /></div>',
  },
}))
vi.mock('@/components/view-mode-toggle.vue', () => ({
  default: {
    name: 'ViewModeToggle',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  default: {
    name: 'DetailEmptyState',
    props: ['title', 'icon'],
    template: '<div class="empty"><slot name="actions" /></div>',
  },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue',
  () => ({
    default: {
      name: 'BoxNode',
      props: ['title', 'count'],
      template: '<div class="box"><slot name="box-count" /></div>',
    },
  })
)

import ListContainer from '../list-container.vue'

const crud = {
  edit: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  refreshList: vi.fn(),
  submit: vi.fn(),
  cancel: vi.fn(),
  refresh: vi.fn(),
  showCreateForm: vi.fn(),
}

// Renders every slot the parent hands over, with per-slot args from `h.slotArgs`,
// so the list container's own markup (and not just its computed state) is observable.
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'asTable', 'skeleton', 'columns', 'class'],
  emits: ['items-received'],
  setup(_, { slots, expose }) {
    expose({ refresh: crud.refresh, showCreateForm: crud.showCreateForm })
    return () =>
      vh(
        'div',
        { class: 'crud' },
        Object.keys(slots).map((name) =>
          vh(
            'div',
            { 'data-slot': name },
            slots[name]({
              items: [],
              item: {},
              edit: crud.edit,
              remove: crud.remove,
              update: crud.update,
              create: crud.create,
              refreshList: crud.refreshList,
              submit: crud.submit,
              cancel: crud.cancel,
              processing: false,
              ...(h.slotArgs[name] || {}),
            })
          )
        )
      )
  },
}

const TooltipStub = {
  name: 'MTooltip',
  template: '<div class="tip"><slot name="trigger" /><slot /></div>',
}
const DeleteStub = {
  name: 'FlotoDeleteBtn',
  emits: ['confirm'],
  template: '<button class="del" @click="$emit(\'confirm\')" />',
}
const ButtonStub = {
  name: 'MButton',
  props: ['disabled', 'loading'],
  emits: ['click'],
  template: '<button class="btn" :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
}
const InputStub = {
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue', 'enterKey'],
  template: '<input class="search" />',
}
const DrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  template:
    '<div class="drawer" :data-open="open"><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
}

const GridStub = {
  name: 'EntityCardGrid',
  props: ['items'],
  template: '<div><slot v-for="i in items" :item="i" /></div>',
}

const BoxStub = {
  name: 'BoxNode',
  props: ['title', 'count'],
  template: '<div class="box"><slot name="box-count" /></div>',
}
const EmptyStub = {
  name: 'DetailEmptyState',
  props: ['title', 'icon'],
  template: '<div class="empty"><slot name="actions" /></div>',
}

const base = {
  moduleName: 'asset',
  resourceId: 7,
  resource: { assetTypeId: 11 },
  type: 'ram_component',
  canCreate: true,
  canEdit: true,
  canDelete: true,
}

const mountList = (props = {}, slots = {}) =>
  shallowMount(ListContainer, {
    props: { ...base, ...props },
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: CrudStub,
        MTooltip: TooltipStub,
        FlotoDeleteBtn: DeleteStub,
        MButton: ButtonStub,
        MInput: InputStub,
        FlotoDrawer: DrawerStub,
        EntityCardGrid: GridStub,
        BoxNode: BoxStub,
        DetailEmptyState: EmptyStub,
      },
    },
  })

const slot = (w, name) => w.find(`[data-slot="${name}"]`)
const st = (w) => w.vm.$.setupState
const crudProps = (w) => w.findComponent({ name: 'FlotoCrudContainer' }).props()

beforeEach(() => {
  vi.clearAllMocks()
  h.fields = []
  h.slotArgs = {}
  h.resolveThrows = false
  h.routes = []
  localStorage.clear()
  mockSearchProps.mockResolvedValue({
    items: [{ totalSlots: 8, totalFree: 3, totalOccupied: 5, totalSize: 2048 }],
  })
  mockSearchSoftware.mockResolvedValue({ items: [] })
})

describe('ListContainer — table columns', () => {
  it('maps fields to columns, honouring columnKey and dropping nameless fields', () => {
    const cols = crudProps(mountList()).columns
    expect(cols.map((c) => c.key)).toEqual(['size', 'slotKey', 'actions'])
  })

  it('drops the action column when the host has no actions', () => {
    const cols = crudProps(mountList({ hasActions: false })).columns
    expect(cols.map((c) => c.key)).toEqual(['size', 'slotKey'])
  })

  it('produces only the action column for a type with no field map', () => {
    expect(crudProps(mountList({ type: 'no_fields' })).columns.map((c) => c.key)).toEqual([
      'actions',
    ])
  })

  it('hides EOS/EOL columns for CMDB only', () => {
    const keys = (m) =>
      crudProps(mountList({ moduleName: m, type: 'eosl' })).columns.map((c) => c.key)
    expect(keys('cmdb')).toEqual(['release', 'actions'])
    expect(keys('asset')).toEqual(['endOfActiveSupportDate', 'endOfLifeDate', 'release', 'actions'])
  })

  it('appends custom field columns for the type path, skipping untitled ones', () => {
    h.fields = [
      {
        id: 1,
        title: 'Root Field',
        inputType: 'text',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '1' },
      },
      {
        id: 2,
        title: 'Leaf Field',
        inputType: 'dependent',
        tree: [{ id: 1 }],
        fieldResolutionType: 'system_field',
        fieldReferenceType: 'user',
        attributes: { model: 'asset', assetComponentType: 'ram_component', assetTypeId: '11' },
      },
      {
        id: 3,
        title: '',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '1' },
      },
      {
        id: 4,
        title: 'Other Type',
        attributes: { model: 'asset', assetPropertyType: 'other', assetTypeId: '1' },
      },
      {
        id: 5,
        title: 'Other Branch',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '99' },
      },
    ]
    const cols = crudProps(mountList()).columns
    expect(cols.map((c) => [c.key, c.name])).toEqual([
      ['size', 'Size'],
      ['slotKey', 'Slot'],
      ['1', 'Root Field'],
      ['2', 'Leaf Field'],
      ['actions', 'action|'],
    ])
  })

  it('has no custom columns when the resource has no type', () => {
    h.fields = [
      {
        id: 1,
        title: 'X',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '1' },
      },
    ]
    expect(crudProps(mountList({ resource: {} })).columns.map((c) => c.key)).toEqual([
      'size',
      'slotKey',
      'actions',
    ])
  })

  it('resolves the CI type path with ci-prefixed attributes for CMDB', () => {
    h.fields = [
      {
        id: 9,
        title: 'CI Field',
        attributes: { model: 'cmdb', ciPropertyType: 'ram_component', ciTypeId: '51' },
      },
    ]
    const cols = crudProps(mountList({ moduleName: 'cmdb', resource: { ciTypeId: 51 } })).columns
    expect(cols.map((c) => c.key)).toContain('9')
  })

  it('yields no custom fields when the type is not in the tree', () => {
    h.fields = [
      {
        id: 1,
        title: 'X',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '1' },
      },
    ]
    const cols = crudProps(mountList({ resource: { assetTypeId: 12345 } })).columns
    expect(cols.map((c) => c.key)).not.toContain('1')
  })
})

describe('ListContainer — create button rules', () => {
  it.each([
    ['canCreate off', { canCreate: false }, [], false],
    ['field cannot be created', { type: 'locked' }, [], false],
    ['no max creation', { type: 'unlimited' }, [1, 2, 3, 4, 5], true],
    ['under max', { type: 'ram_component' }, [1], true],
    ['at max', { type: 'ram_component' }, [1, 2], false],
    ['max with no items', { type: 'ram_component' }, [], true],
  ])('%s', (_n, props, items, expected) => {
    expect(st(mountList(props)).enableCreateButton(items)).toBe(expected)
  })

  it.each([
    ['allows edit', { type: 'ram_component', canEdit: true }, true],
    ['respects canEdit prop', { type: 'ram_component', canEdit: false }, false],
    ['field-level canEdit false wins', { type: 'no_edit', canEdit: true }, false],
  ])('edit button state %s', (_n, props, expected) => {
    expect(st(mountList(props)).enableEditButton).toBe(expected)
  })
})

describe('ListContainer — CRUD wiring and item reporting', () => {
  it('fetches with the current search term', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const w = mountList({ fetchFn, searchable: true })
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'ram')
    await nextTick()
    crudProps(w).fetchFn(25, 50)
    expect(fetchFn).toHaveBeenCalledWith({ name: 'ram' }, 25, 50)
  })

  it('throws when no fetch function was supplied', () => {
    expect(() => crudProps(mountList()).fetchFn(10, 0)).toThrow('fetch function is missing')
  })

  it('reports received pages and the new count after a delete', async () => {
    const deleteFn = vi.fn().mockResolvedValue('ok')
    const w = mountList({ deleteFn, type: 'unlimited' })
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [
      { id: 1 },
      { id: 2 },
    ])
    expect(w.emitted('items-change')[0][0]).toHaveLength(2)
    const result = await crudProps(w).deleteFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith(1)
    expect(result).toBe('ok')
    expect(w.emitted('items-change')[1][0]).toEqual([{ id: 2 }])
  })

  it('refreshes slot totals after deleting, creating or updating a RAM entry', async () => {
    const fn = vi.fn().mockResolvedValue({ id: 3 })
    const w = mountList({ deleteFn: fn, createFn: fn, updateFn: fn })
    await flushPromises()
    mockSearchProps.mockClear()
    await crudProps(w).deleteFn({ id: 1 })
    await crudProps(w).createFn({})
    await crudProps(w).updateFn({})
    expect(mockSearchProps).toHaveBeenCalledTimes(3)
    expect(mockSearchProps).toHaveBeenCalledWith('asset', 7, 'ram_property_group')
  })

  it('does not refetch slot totals for other types', async () => {
    const fn = vi.fn().mockResolvedValue({ id: 3 })
    const w = mountList({ type: 'unlimited', deleteFn: fn, createFn: fn, updateFn: fn })
    await crudProps(w).deleteFn({ id: 1 })
    await crudProps(w).createFn({})
    await crudProps(w).updateFn({})
    expect(mockSearchProps).not.toHaveBeenCalled()
  })

  it('appends a created record to the reported items but ignores an empty response', async () => {
    const createFn = vi.fn().mockResolvedValueOnce({ id: 9 }).mockResolvedValueOnce(undefined)
    const w = mountList({ type: 'unlimited', createFn })
    await crudProps(w).createFn({ a: 1 })
    expect(w.emitted('items-change').at(-1)[0]).toEqual([{ id: 9 }])
    await crudProps(w).createFn({ a: 2 })
    expect(w.emitted('items-change')).toHaveLength(1)
  })

  it('forwards update payloads to the host callback', async () => {
    const updateFn = vi.fn().mockResolvedValue('u')
    const w = mountList({ type: 'unlimited', updateFn })
    expect(await crudProps(w).updateFn({ id: 1 })).toBe('u')
    expect(updateFn).toHaveBeenCalledWith({ id: 1 })
  })

  it.each([
    ['delete', 'deleteFn', 'canDelete', { id: 1 }],
    ['update', 'updateFn', 'canEdit', {}],
    ['create', 'createFn', 'canCreate', {}],
  ])('%s throws only when allowed but unwired', (_n, fn, perm, arg) => {
    expect(() => crudProps(mountList({ type: 'unlimited', [perm]: true }))[fn](arg)).toThrow(
      'function is missing'
    )
    const w = mountList({ type: 'unlimited', canDelete: false, canEdit: false, canCreate: false })
    expect(crudProps(w)[fn](arg)).toBeUndefined()
  })

  it('loads the RAM slot summary on mount only for RAM components', async () => {
    const w = mountList()
    await flushPromises()
    expect(st(w).ramSlotData.totalSlots).toBe(8)
    mockSearchProps.mockClear()
    mountList({ type: 'unlimited' })
    await flushPromises()
    expect(mockSearchProps).not.toHaveBeenCalled()
  })
})

describe('ListContainer — toolbar (add-controls slot)', () => {
  const controls = (args) => {
    h.slotArgs['add-controls'] = args
  }

  it('shows the add button only when there is something to add to and edit is allowed', () => {
    controls({ items: [{ id: 1 }] })
    expect(slot(mountList({ type: 'unlimited' }), 'add-controls').findAll('button')).toHaveLength(1)
    expect(
      slot(mountList({ type: 'unlimited', canEdit: false }), 'add-controls')
        .find('button')
        .exists()
    ).toBe(false)
    controls({ items: [] })
    expect(
      slot(mountList({ type: 'unlimited' }), 'add-controls')
        .find('button')
        .exists()
    ).toBe(false)
  })

  it('hides the whole toolbar when headerless and not searchable', () => {
    controls({ items: [{ id: 1 }] })
    const w = mountList({ type: 'unlimited', headerless: true })
    expect(slot(w, 'add-controls').find('button').exists()).toBe(false)
  })

  it('shows the search box for searchable lists and refreshes on enter', () => {
    controls({ items: [] })
    const w = mountList({ type: 'unlimited', searchable: true })
    w.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
    expect(crud.refreshList).toHaveBeenCalled()
  })

  it('hides the search box when not searchable', () => {
    controls({ items: [{ id: 1 }] })
    expect(mountList({ type: 'unlimited' }).findComponent({ name: 'MInput' }).exists()).toBe(false)
  })

  it('click on add calls the crud create for inline-form types', () => {
    controls({ items: [{ id: 1 }] })
    const w = mountList({ type: 'unlimited' })
    slot(w, 'add-controls').find('button').trigger('click')
    expect(crud.create).toHaveBeenCalled()
    expect(st(w).showSoftwareSelectionDrawer).toBe(false)
  })

  it.each(['software_component', 'mobile_application_component'])(
    'click on add for %s opens the picker drawer instead',
    (type) => {
      controls({ items: [{ id: 1 }] })
      const w = mountList({ type, asTable: true })
      slot(w, 'add-controls').find('button').trigger('click')
      expect(crud.create).not.toHaveBeenCalled()
      expect(st(w).showSoftwareSelectionDrawer).toBe(true)
    }
  )

  it('shows the view toggle only for table-mode software', () => {
    controls({ items: [{ id: 1 }] })
    const software = mountList({ type: 'software_component', asTable: true })
    expect(software.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(true)
    expect(
      mountList({ type: 'software_component' }).findComponent({ name: 'ViewModeToggle' }).exists()
    ).toBe(false)
    expect(
      mountList({ type: 'ram_component', asTable: true })
        .findComponent({ name: 'ViewModeToggle' })
        .exists()
    ).toBe(false)
  })

  it('shows slot totals for RAM components, with and without installed size', async () => {
    const w = mountList()
    await flushPromises()
    const boxes = w.findAllComponents({ name: 'BoxNode' })
    expect(boxes.map((b) => b.props('count')).slice(0, 3)).toEqual([8, 3, 5])
    expect(boxes[3].text()).toBe('2048gb')
    mockSearchProps.mockResolvedValue({ items: [{ totalSize: 0 }] })
    const empty = mountList()
    await flushPromises()
    expect(empty.findAllComponents({ name: 'BoxNode' })[3].text()).toBe('0')
  })

  it('shows no slot summary for other types', () => {
    controls({ items: [] })
    expect(mountList({ type: 'unlimited' }).findAllComponents({ name: 'BoxNode' })).toHaveLength(0)
  })
})

describe('ListContainer — empty state', () => {
  it('offers an add action when creating is possible and editing is allowed', () => {
    const w = mountList({ type: 'unlimited' })
    expect(slot(w, 'no-data').find('.empty button').exists()).toBe(true)
  })

  it.each([
    ['cannot edit', { canEdit: false }],
    ['cannot create', { canCreate: false }],
  ])('omits the add action when the user %s', (_n, props) => {
    const w = mountList({ type: 'unlimited', ...props })
    expect(slot(w, 'no-data').find('.empty button').exists()).toBe(false)
  })

  it('add action opens the form through the crud container', async () => {
    const w = mountList({ type: 'unlimited' })
    await slot(w, 'no-data').find('.empty button').trigger('click')
    expect(crud.showCreateForm).toHaveBeenCalled()
  })

  it('add action opens the picker for software', async () => {
    const w = mountList({ type: 'software_component' })
    await slot(w, 'no-data').find('.empty button').trigger('click')
    expect(st(w).showSoftwareSelectionDrawer).toBe(true)
    expect(crud.showCreateForm).not.toHaveBeenCalled()
  })

  it('lets the host replace the empty state and hands it the create trigger', async () => {
    let received
    const w = mountList(
      { type: 'unlimited' },
      {
        'no-data': (p) => {
          received = p
          return vh('p', { class: 'custom-empty' }, 'custom')
        },
      }
    )
    expect(w.find('.custom-empty').exists()).toBe(true)
    expect(w.find('.empty').exists()).toBe(false)
    received.create()
    expect(crud.showCreateForm).toHaveBeenCalled()
  })

  it('exposes showCreateForm to the host', () => {
    const w = mountList({ type: 'unlimited' })
    w.vm.showCreateForm()
    expect(crud.showCreateForm).toHaveBeenCalled()
  })
})

describe('ListContainer — software picker drawer', () => {
  it.each([
    ['mobile_application_component', 'mobile_application_component'],
    ['software_component', 'software'],
  ])('titles the drawer for %s', (type, expected) => {
    const w = mountList({ type })
    expect(w.find('.drawer').text()).toContain(expected)
  })

  it('disables Add until something is selected', async () => {
    const w = mountList({ type: 'software_component' })
    expect(w.findAll('.drawer .btn')[0].attributes('disabled')).toBeDefined()
    w.findComponent({ name: 'AssetSelectionList' }).vm.$emit('selection-change', [{ id: 1 }])
    await nextTick()
    expect(w.findAll('.drawer .btn')[0].attributes('disabled')).toBeUndefined()
  })

  it('adds the selected software ids, refreshes the list and closes the drawer', async () => {
    const createFn = vi.fn().mockResolvedValue({ id: 5 })
    const w = mountList({ type: 'software_component', createFn })
    w.findComponent({ name: 'AssetSelectionList' }).vm.$emit('selection-change', [
      { id: 3 },
      { id: 4 },
    ])
    st(w).showSoftwareSelectionDrawer = true
    await nextTick()
    await w.findAll('.drawer .btn')[0].trigger('click')
    await flushPromises()
    expect(createFn).toHaveBeenCalledWith([3, 4])
    expect(crud.refresh).toHaveBeenCalled()
    expect(st(w).showSoftwareSelectionDrawer).toBe(false)
    expect(st(w).selectedSoftwares).toEqual([])
  })

  it('closes the drawer even when adding fails', async () => {
    const createFn = vi.fn().mockRejectedValue(new Error('x'))
    const w = mountList({ type: 'software_component', createFn })
    st(w).showSoftwareSelectionDrawer = true
    const p = st(w).handleAddSoftwares()
    await expect(p).rejects.toThrow('x')
    expect(st(w).showSoftwareSelectionDrawer).toBe(false)
    expect(crud.refresh).not.toHaveBeenCalled()
  })

  it('cancel and hide close the drawer', async () => {
    const w = mountList({ type: 'software_component' })
    st(w).showSoftwareSelectionDrawer = true
    await nextTick()
    await w.findAll('.drawer .btn')[1].trigger('click')
    expect(st(w).showSoftwareSelectionDrawer).toBe(false)
  })

  it('searches software components for this resource', async () => {
    const w = mountList({ type: 'software_component' })
    const fetchFn = w.findComponent({ name: 'AssetSelectionList' }).props('fetchFn')
    await fetchFn(null, [{ f: 1 }], 10, 20)
    expect(mockSearchSoftware).toHaveBeenCalledWith(7, [{ f: 1 }], 10, 20)
  })
})

describe('ListContainer — item rendering', () => {
  it('renders a record through PropertyComponentItem with permissions and custom fields', () => {
    h.slotArgs.item = { item: { id: 4 } }
    const w = mountList({ type: 'unlimited', canDelete: false })
    const item = w.findComponent({ name: 'PropertyComponentItem' })
    expect(item.props()).toMatchObject({ item: { id: 4 }, canEdit: true, canDelete: false })
  })

  it('wires edit/remove/update from the item to the container', () => {
    const w = mountList({ type: 'unlimited' })
    const item = w.findComponent({ name: 'PropertyComponentItem' })
    item.vm.$emit('edit')
    item.vm.$emit('remove')
    item.vm.$emit('update')
    expect([crud.edit, crud.remove, crud.update].every((f) => f.mock.calls.length === 1)).toBe(true)
  })

  it('lets the host draw the record and gives it the editing context', () => {
    let ctx
    const w = mountList(
      { type: 'unlimited', canEdit: false },
      { item: (p) => ((ctx = p), vh('b', { class: 'host-item' })) }
    )
    expect(w.find('.host-item').exists()).toBe(true)
    expect(w.findComponent({ name: 'PropertyComponentItem' }).exists()).toBe(false)
    expect(ctx).toMatchObject({ canEdit: false, canDelete: true })
    expect(ctx.fieldDetails.fields).toHaveLength(1)
  })

  it('renders software as cards by default in table mode, linking only when creating is allowed', () => {
    h.slotArgs['list-items'] = { items: [{ id: 1, softwareAssetId: 77 }] }
    const w = mountList({ type: 'software_component', asTable: true })
    const card = w.findComponent({ name: 'SoftwareCardItem' })
    expect(card.props('link')).toEqual({
      name: 'asset-view',
      params: { id: 77, assetType: 'asset_software' },
    })
    card.vm.$emit('edit')
    card.vm.$emit('remove')
    expect(crud.edit).toHaveBeenCalled()
    expect(crud.remove).toHaveBeenCalled()
    expect(crudProps(w).asTable).toBe(false)
    expect(crudProps(w).skeleton).toBe('card')
    const noLink = mountList({ type: 'software_component', asTable: true, canCreate: false })
    expect(noLink.findComponent({ name: 'SoftwareCardItem' }).props('link')).toBe('')
  })

  it('uses the table when the saved view mode is list', async () => {
    localStorage.setItem('asset-software-view-mode', 'list')
    const w = mountList({ type: 'software_component', asTable: true })
    expect(crudProps(w).asTable).toBe(true)
    expect(crudProps(w).skeleton).toBe('table')
    expect(w.findComponent({ name: 'SoftwareCardItem' }).exists()).toBe(false)
  })

  describe('switching view', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['requestAnimationFrame'] }))
    afterEach(() => vi.useRealTimers())

    it.each([
      ['list', 'card', 'FlotoCardSkeleton'],
      ['card', 'list', 'FlotoTableSkeleton'],
    ])('shows the %s -> %s skeleton while the view swaps', async (from, to, skeleton) => {
      localStorage.setItem('asset-software-view-mode', from)
      const w = mountList({ type: 'software_component', asTable: true })
      st(w).viewMode = to
      await nextTick()
      expect(st(w).switchingView).toBe(true)
      expect(slot(w, 'list-items').findComponent({ name: skeleton }).exists()).toBe(true)
      vi.advanceTimersByTime(100)
      await nextTick()
      expect(st(w).switchingView).toBe(false)
    })
  })
})

describe('ListContainer — form slots', () => {
  it.each([
    [{ id: 1 }, '', 'edit_type'],
    [{ id: 1 }, 'Custom title', 'Custom title'],
    [{}, '', 'add_type'],
  ])('form header for %j with formTitle %j', (item, formTitle, expected) => {
    h.slotArgs['form-header'] = { item }
    const w = mountList({ type: 'unlimited', formTitle })
    expect(slot(w, 'form-header').text()).toContain(expected)
  })

  it('creating uses the full field set; editing uses the filtered one', () => {
    const formFieldFilter = (f) => f.paramName === 'size'
    h.slotArgs['form-items'] = { item: {} }
    const create = mountList({ formFieldFilter }).findComponent({ name: 'PropertyComponentForm' })
    expect(create.props('fieldDetails').fields.map((f) => f.paramName)).toEqual([
      'size',
      'slot',
      'noName',
    ])
    h.slotArgs['form-items'] = { item: { id: 1 } }
    const edit = mountList({ formFieldFilter }).findComponent({ name: 'PropertyComponentForm' })
    expect(edit.props('fieldDetails').fields.map((f) => f.paramName)).toEqual(['size'])
  })

  it('edits with the unfiltered details when no filter is given', () => {
    h.slotArgs['form-items'] = { item: { id: 1 } }
    const edit = mountList().findComponent({ name: 'PropertyComponentForm' })
    expect(edit.props('fieldDetails').fields).toHaveLength(3)
  })

  it('edits a type with an empty field map without fields', () => {
    h.slotArgs['form-items'] = { item: { id: 1 } }
    const edit = mountList({ type: 'no_fields', formFieldFilter: () => true }).findComponent({
      name: 'PropertyComponentForm',
    })
    expect(edit.props('fieldDetails').fields).toEqual([])
  })

  it('withholds custom fields from an edit form that opted out', () => {
    h.fields = [
      {
        id: 1,
        title: 'CF',
        attributes: { model: 'asset', assetPropertyType: 'ram_component', assetTypeId: '1' },
      },
    ]
    h.slotArgs['form-items'] = { item: { id: 1 } }
    expect(
      mountList({ formCustomFields: false })
        .findComponent({ name: 'PropertyComponentForm' })
        .props('customFields')
    ).toEqual([])
    expect(
      mountList().findComponent({ name: 'PropertyComponentForm' }).props('customFields')
    ).toHaveLength(1)
    h.slotArgs['form-items'] = { item: {} }
    expect(
      mountList({ formCustomFields: false })
        .findComponent({ name: 'PropertyComponentForm' })
        .props('customFields')
    ).toHaveLength(1)
  })

  it.each([
    [{ id: 1 }, 'update'],
    [{}, 'add'],
  ])('submit button reads correctly for %j', (item, label) => {
    h.slotArgs['form-actions'] = { item }
    const w = mountList()
    const buttons = slot(w, 'form-actions').findAll('button')
    expect(buttons[0].text()).toBe(label)
    buttons[0].trigger('click')
    buttons[1].trigger('click')
    expect(crud.submit).toHaveBeenCalled()
    expect(crud.cancel).toHaveBeenCalled()
  })
})

describe('ListContainer — row actions', () => {
  const actions = (w) => slot(w, 'actions')

  it('shows edit and delete according to permissions', () => {
    const full = actions(mountList({ type: 'unlimited' }))
    expect(full.findAll('button.btn')).toHaveLength(1)
    expect(full.find('.del').exists()).toBe(true)
    const none = actions(mountList({ type: 'unlimited', canEdit: false, canDelete: false }))
    expect(none.find('button').exists()).toBe(false)
  })

  it('edit and confirmed delete act on the row', () => {
    h.slotArgs.actions = { item: { id: 2 } }
    const w = mountList({ type: 'unlimited' })
    actions(w).find('button.btn').trigger('click')
    expect(crud.edit).toHaveBeenCalledWith({ id: 2 })
    actions(w).find('.del').trigger('click')
    expect(crud.remove).toHaveBeenCalled()
  })
})

describe('ListContainer — cell slots', () => {
  const cellFor = (name, item, props) => {
    h.slotArgs[name] = { item }
    return slot(mountList({ type: 'unlimited', ...props }), name)
  }

  it.each([
    [true, 'A'],
    [false, 'SPAN'],
  ])('software name is a link only when creating is allowed (canCreate=%s)', (canCreate, tag) => {
    const el = cellFor(
      'softwareName',
      { softwareName: 'Chrome', softwareAssetId: 3 },
      { canCreate }
    ).find('td > *')
    expect(el.element.tagName).toBe(tag)
    expect(el.text()).toBe('Chrome')
    if (canCreate) expect(el.attributes('href')).toBe('#/asset-view/3/asset_software')
  })

  it('app name links to the software asset', () => {
    const a = cellFor('appName', { appName: 'Maps', softwareAssetId: 4 }).find('a')
    expect(a.attributes('href')).toBe('#/asset-view/4/asset_software')
  })

  it.each([
    [
      'nutanix hardware',
      { nutanixModel: 'asset', id: 5, name: 'N' },
      'asset',
      '#/asset-view/5/asset_hardware',
      'N',
    ],
    [
      'nutanix CI',
      { nutanixModel: 'cmdb', id: 6, name: 'N2' },
      'asset',
      '#/cmdb-view/6/cmdb',
      'N2',
    ],
    ['hardware record', { id: 7, name: 'HW' }, 'asset', '#/asset-view/7/asset_hardware', 'HW'],
    [
      'CI record shows ciName',
      { id: 8, name: 'x', ciName: 'CI-8' },
      'cmdb',
      '#/cmdb-view/8/cmdb',
      'CI-8',
    ],
  ])('name cell for %s', (_n, item, moduleName, href, text) => {
    const a = cellFor('name', item, { moduleName }).find('a')
    expect(a.attributes('href')).toBe(href)
    expect(a.text()).toBe(text)
  })

  it('falls back to # when a link cannot be resolved', () => {
    h.resolveThrows = true
    expect(cellFor('name', { id: 1, name: 'a' }).find('a').attributes('href')).toBe('#')
    expect(cellFor('name', { id: 1, nutanixModel: 'asset' }).find('a').attributes('href')).toBe('#')
    expect(cellFor('appName', { softwareAssetId: 1 }).find('a').attributes('href')).toBe('#')
  })

  it('renders the manufacturer only when set', () => {
    const withId = cellFor('manufacturerId', { manufacturerId: 12 })
    expect(withId.findComponent({ name: 'ManufacturerPicker' }).props('modelValue')).toBe(12)
    expect(
      cellFor('manufacturerId', {}).findComponent({ name: 'ManufacturerPicker' }).exists()
    ).toBe(false)
  })

  it.each([
    ['accountType', 'admin', 'Administrator'],
    ['accountType', 'nope', ''],
    ['accountType', undefined, ''],
    ['licenseType', 'full', 'Full License'],
    ['licenseType', 'nope', ''],
    ['licenseType', undefined, ''],
    ['osCompatibility', 'x64', '64 bit'],
    ['osCompatibility', 'nope', ''],
    ['osCompatibility', undefined, ''],
  ])('%s cell for %s shows "%s"', (name, value, expected) => {
    expect(cellFor(name, { [name]: value }).text()).toBe(expected)
  })

  it.each([
    [true, 'true'],
    [false, 'false'],
  ])('disabled=%s renders the enum label', (value, key) => {
    expect(cellFor('disabled', { disabled: value }).text()).toBe(`asset_enum.${key}`)
  })

  it('formats install date with a tooltip title', () => {
    const td = cellFor('installDate', { installDate: 99 }).find('td')
    expect(td.attributes('title')).toBe('dt:99:undefined')
    expect(td.text()).toBe('dt:99:false')
  })

  it.each([
    [2048, 'bytes:2048:mb'],
    [0, ''],
  ])('installed size %s', (value, expected) => {
    expect(cellFor('installedsize', { installedsize: value }).text()).toBe(expected)
  })

  it('shows memory size for VM or host groups', () => {
    expect(cellFor('memorySize', { NutanixVmPropertyGroup: { memorySize: 5 } }).text()).toBe(
      'bytes:5:gb'
    )
    expect(cellFor('memorySize', { NutanixHostPropertyGroup: { memorySize: 6 } }).text()).toBe(
      'bytes:6:gb'
    )
  })

  it('shows CPU speed in GHz', () => {
    expect(cellFor('cpuSpeed', { NutanixHostPropertyGroup: { cpuSpeed: 3 } }).text()).toBe(
      'hertz:3:ghz'
    )
  })

  it.each([
    ['UUID', { NutanixVmPropertyGroup: { UUID: 'vm' } }, 'vm'],
    ['UUID', { NutanixClusterPropertyGroup: { UUID: 'cl' } }, 'cl'],
    ['UUID', {}, '---'],
    ['powerState', { NutanixVmPropertyGroup: { powerState: 'on' } }, 'on'],
    ['powerState', {}, '---'],
    ['hyperVType', { NutanixVmPropertyGroup: { hyperVType: 'g2' } }, 'g2'],
    ['hostUUID', { NutanixVmPropertyGroup: { hostUUID: 'h' } }, 'h'],
    ['poolId', { NutanixStoragePoolPropertyGroup: { poolId: 'p' } }, 'p'],
    ['uuid', { NutanixStoragePoolPropertyGroup: { uuid: 'sp' } }, 'sp'],
    ['uuid', { NutanixStorageContainerPropertyGroup: { uuid: 'sc' } }, 'sc'],
    ['uuid', {}, '---'],
    ['containerId', { NutanixStorageContainerPropertyGroup: { containerId: 'c' } }, 'c'],
    ['state', { NutanixHostPropertyGroup: { state: 'up' } }, 'up'],
    ['state', { NutanixClusterPropertyGroup: { state: 'ok' } }, 'ok'],
    ['state', {}, '---'],
    ['numberOfVms', { NutanixHostPropertyGroup: { numberOfVms: 3 } }, '3'],
    ['hostType', { NutanixHostPropertyGroup: { hostType: 'hc' } }, 'hc'],
    ['cvmIP', { NutanixHostPropertyGroup: { cvmIP: '1.1.1.1' } }, '1.1.1.1'],
    ['clusterName', { NutanixClusterPropertyGroup: { clusterName: 'cn' } }, 'cn'],
    ['nutanixClusterVersion', { NutanixClusterPropertyGroup: { version: '6' } }, '6'],
    ['internalSubnet', { NutanixClusterPropertyGroup: { internalSubnet: 'i' } }, 'i'],
    ['externalSubnet', { NutanixClusterPropertyGroup: { externalSubnet: 'e' } }, 'e'],
    ['architecture', { NutanixClusterPropertyGroup: { architecture: 'x86' } }, 'x86'],
    ['architecture', {}, '---'],
  ])('nutanix cell %s resolves %j to %s', (name, item, expected) => {
    expect(cellFor(name, item).text()).toBe(expected)
  })

  it('sums storage size from pool or container', () => {
    expect(cellFor('size', { NutanixStoragePoolPropertyGroup: { size: 9 } }).text()).toBe(
      'bytes:9:gb'
    )
    expect(cellFor('size', { NutanixStorageContainerPropertyGroup: { size: 8 } }).text()).toBe(
      'bytes:8:gb'
    )
  })

  describe('custom field cells', () => {
    beforeEach(() => {
      h.fields = [
        {
          id: 1,
          title: 'Plain',
          inputType: 'text',
          attributes: { model: 'asset', assetPropertyType: 'unlimited', assetTypeId: '1' },
        },
        {
          id: 2,
          title: 'Dep',
          inputType: 'dependent',
          tree: [{ id: 10, name: 'Ten', children: [{ id: 20, name: 'Twenty' }] }],
          attributes: { model: 'asset', assetPropertyType: 'unlimited', assetTypeId: '1' },
        },
        {
          id: 3,
          title: 'Sys',
          inputType: 'text',
          fieldResolutionType: 'system_field',
          fieldReferenceType: 'user',
          attributes: { model: 'asset', assetPropertyType: 'unlimited', assetTypeId: '1' },
        },
      ]
    })

    it('shows the converted value, or a dash when empty', () => {
      expect(cellFor('1', { fieldValueDetails: { 1: 'v' } }).text()).toBe('text:v:')
      expect(cellFor('1', { fieldValueDetails: {} }).text()).toBe('---')
      expect(cellFor('1', {}).text()).toBe('---')
    })

    it('resolves dependent values by tree name, or a dash when unknown', () => {
      expect(cellFor('2', { fieldValueDetails: { 2: 20 } }).text()).toBe('Twenty')
      expect(cellFor('2', { fieldValueDetails: { 2: 999 } }).text()).toBe('---')
      expect(cellFor('2', {}).text()).toBe('---')
    })

    it('renders system-resolved fields through the read-only picker', () => {
      const picker = cellFor('3', { fieldValueDetails: { 3: 44 } }).findComponent({
        name: 'CustomAsSystemPicker',
      })
      expect(picker.props('modelValue')).toBe(44)
      expect(picker.props('fieldReferenceType')).toBe('user')
    })

    it('tolerates a record with no field values for a system field', () => {
      const picker = cellFor('3', {}).findComponent({ name: 'CustomAsSystemPicker' })
      expect(picker.props('modelValue')).toBeUndefined()
    })
  })
})
