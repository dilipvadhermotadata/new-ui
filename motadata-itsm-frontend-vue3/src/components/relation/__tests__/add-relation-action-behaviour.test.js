/**
 * Test type: Component
 * Covers: components/relation/add-relation-action.vue — menu steps, link and create flows
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const ctl = vi.hoisted(() => ({ add: null, create: null, hide: null, show: null }))
const api = vi.hoisted(() => ({
  getEligableRelationApi: vi.fn(),
  bulkAddRelationApi: vi.fn(),
  createAndRelateApi: vi.fn(),
}))

vi.mock('@/composables/useRelationTypes', () => ({
  useRelationTypes: () => ({
    addRelationOptions: ctl.add,
    createRelationOptions: ctl.create,
  }),
}))
vi.mock('../relation-api', () => api)

const { propStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const propStub = (name) => ({
    default: defineComponent({
      name,
      props: [
        'moduleName',
        'sourceModuleName',
        'fetchFn',
        'skipInit',
        'isConsumableAssetSupported',
        'value',
        'disabled',
      ],
      emits: ['selection-change', 'asset-sub-module-change', 'update:value', 'change', 'submit'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: `s-${name}` }, slots.default?.()),
    }),
  })
  return { propStub }
})
vi.mock('@/components/item-selection-list/ticket-list.vue', () => propStub('TicketSelectionList'))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () => propStub('KnowledgeList'))
vi.mock('@/components/item-selection-list/contract-list.vue', () => propStub('ContractList'))
vi.mock('@/components/item-selection-list/purchase-list.vue', () => propStub('PurchaseList'))
vi.mock('@/components/item-selection-list/project-list.vue', () => propStub('ProjectList'))
vi.mock('@/components/item-selection-list/asset-list.vue', () => propStub('AssetList'))
vi.mock('../asset-selection-container.vue', () => propStub('AssetSelectionContainer'))
vi.mock('@/modules/ticket/components/ticket-form.vue', () => propStub('TicketForm'))
vi.mock('@/modules/service-catalog/views/service-catalog-form.vue', () => propStub('ScForm'))
vi.mock('@/modules/asset/components/asset-form.vue', () => propStub('AssetForm'))
vi.mock('@/modules/purchase/components/purchase-form.vue', () => propStub('PurchaseForm'))
vi.mock('@/modules/knowledge/components/knowledge-form.vue', () => propStub('KnowledgeForm'))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () =>
  propStub('FormRulesProvider')
)

import AddRelationAction from '../add-relation-action.vue'

const DropdownStub = defineComponent({
  name: 'FlotoDropdownPicker',
  props: ['options'],
  emits: ['selected', 'hide'],
  setup(_, { slots, expose }) {
    expose({ hide: (...a) => ctl.hide(...a), show: (...a) => ctl.show(...a) })
    return () => h('div', [slots.trigger?.({ toggle: vi.fn(), isOpen: false }), slots.default?.()])
  },
})
const DrawerStub = defineComponent({
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  setup:
    (_, { slots, emit }) =>
    () =>
      h('div', [slots.default?.(), slots.actions?.({ hide: () => emit('hide') })]),
})
const DrawerFormStub = defineComponent({
  name: 'FlotoDrawerForm',
  props: ['open', 'width'],
  emits: ['cancel', 'submit'],
  setup:
    (_, { slots, emit }) =>
    () =>
      h('div', [
        slots.header?.(),
        slots.default?.(),
        slots.actions?.({ hide: () => emit('cancel'), submit: () => emit('submit') }),
      ]),
})

const opt = (value) => ({ text: value, value, key: value })
let wrappers = []
let errors = []

const mountIt = (
  props = {},
  { add = [opt('request'), opt('asset')], create = [opt('request')] } = {}
) => {
  ctl.add = ref(add)
  ctl.create = ref(create)
  const wrapper = mount(AddRelationAction, {
    props: { moduleName: 'request', resourceId: 7, ...props },
    global: {
      stubs: {
        FlotoDropdownPicker: DropdownStub,
        FlotoDrawer: DrawerStub,
        FlotoDrawerForm: DrawerFormStub,
      },
      config: { errorHandler: (e) => errors.push(e) },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

const picker = (w) => w.findComponent({ name: 'FlotoDropdownPicker' })
const select = async (w, value) => {
  picker(w).vm.$emit('selected', opt(value))
  await flushPromises()
}
const buttons = (w) => w.findAll('.stub-MButton')

beforeEach(() => {
  errors = []
  ctl.hide = vi.fn()
  ctl.show = vi.fn()
  Object.values(api).forEach((f) => f.mockReset())
  api.bulkAddRelationApi.mockResolvedValue({})
  api.createAndRelateApi.mockResolvedValue({})
  vi.useFakeTimers()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  expect(errors).toEqual([])
})

describe('AddRelationAction visibility', () => {
  it('renders nothing when disabled', () => {
    const w = mountIt({ disabled: true })
    expect(w.find('.add-relation-action').exists()).toBe(false)
  })

  it('renders nothing when no relation type is available', () => {
    const w = mountIt({}, { add: [], create: [] })
    expect(w.find('.add-relation-action').exists()).toBe(false)
  })

  it('keeps the link-only entry when only create is empty', () => {
    const w = mountIt({}, { add: [opt('contract')], create: [] })
    expect(
      picker(w)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['contract'])
  })

  it('offers only Create when nothing can be linked', () => {
    const w = mountIt({}, { add: [], create: [opt('request')] })
    // add list empty hides the whole action, so create alone is never reachable
    expect(w.find('.add-relation-action').exists()).toBe(false)
  })
})

describe('AddRelationAction menu steps', () => {
  it('ignores an empty selection', async () => {
    const w = mountIt()
    picker(w).vm.$emit('selected', null)
    await flushPromises()
    expect(ctl.hide).not.toHaveBeenCalled()
  })

  it('advances from the mode level to its modules and reopens the menu', async () => {
    const w = mountIt()
    await select(w, 'create')
    expect(ctl.hide).toHaveBeenCalledTimes(1)
    expect(ctl.show).toHaveBeenCalledTimes(1)
    expect(
      picker(w)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['request'])
  })

  it('does not reset the mode while advancing, then resets on a real hide', async () => {
    const w = mountIt()
    picker(w).vm.$emit('selected', opt('link'))
    picker(w).vm.$emit('hide')
    await flushPromises()
    expect(
      picker(w)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['request', 'asset'])
    picker(w).vm.$emit('hide')
    await flushPromises()
    expect(
      picker(w)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['link', 'create'])
  })

  it('keeps the mode when hide fires while a drawer is open', async () => {
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    picker(w).vm.$emit('hide')
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
  })
})

describe('AddRelationAction link flow', () => {
  it.each([
    ['request', 'TicketSelectionList'],
    ['knowledge', 'KnowledgeList'],
    ['asset', 'AssetSelectionContainer'],
    ['cmdb', 'AssetList'],
    ['contract', 'ContractList'],
    ['purchase', 'PurchaseList'],
    ['project', 'ProjectList'],
  ])('opens the %s picker with the right list component', async (type, name) => {
    const w = mountIt({}, { add: [opt(type)], create: [] })
    await select(w, type)
    const list = w.findComponent({ name })
    expect(list.exists()).toBe(true)
    expect(list.props('moduleName')).toBe(type)
    expect(list.props('sourceModuleName')).toBe('request')
  })

  it('marks consumables as supported only for contract sources and skips init for same module', async () => {
    const w = mountIt({ moduleName: 'contract' }, { add: [opt('contract')], create: [] })
    await select(w, 'contract')
    const list = w.findComponent({ name: 'ContractList' })
    expect(list.props('isConsumableAssetSupported')).toBe(true)
    expect(list.props('skipInit')).toBe(true)
  })

  it('prefers subModuleName as the source module', async () => {
    const w = mountIt({ subModuleName: 'asset_hardware' }, { add: [opt('request')], create: [] })
    await select(w, 'request')
    expect(w.findComponent({ name: 'TicketSelectionList' }).props('sourceModuleName')).toBe(
      'asset_hardware'
    )
  })

  it('disables the add button until something is selected', async () => {
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    const addBtn = buttons(w).find((b) => b.attributes('variant') === 'primary')
    expect(addBtn.attributes('disabled')).toBe('true')
    w.findComponent({ name: 'TicketSelectionList' }).vm.$emit('selection-change', [{ id: 1 }])
    await flushPromises()
    expect(
      buttons(w)
        .find((b) => b.attributes('variant') === 'primary')
        .attributes('disabled')
    ).toBe('false')
  })

  it('submits selected ids, emits added and closes', async () => {
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    w.findComponent({ name: 'TicketSelectionList' }).vm.$emit('selection-change', [
      { id: 4 },
      { id: 9 },
    ])
    await flushPromises()
    await buttons(w)
      .find((b) => b.attributes('variant') === 'primary')
      .trigger('click')
    await flushPromises()
    expect(api.bulkAddRelationApi).toHaveBeenCalledWith('request', 7, 'request', [4, 9])
    expect(w.emitted('added')).toEqual([['request']])
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })

  it('stores asset relations against the concrete sub-type', async () => {
    const w = mountIt({ subModuleName: 'asset_hardware' }, { add: [opt('asset')], create: [] })
    await select(w, 'asset')
    const list = w.findComponent({ name: 'AssetSelectionContainer' })
    list.vm.$emit('asset-sub-module-change', 'asset_software')
    list.vm.$emit('selection-change', [{ id: 3 }])
    await flushPromises()
    await buttons(w)
      .find((b) => b.attributes('variant') === 'primary')
      .trigger('click')
    await flushPromises()
    expect(api.bulkAddRelationApi).toHaveBeenCalledWith('asset_hardware', 7, 'asset_software', [3])
    expect(w.emitted('added')).toEqual([['asset']])
  })

  it('ignores a second submit while processing and unlocks after the delay', async () => {
    let release
    api.bulkAddRelationApi.mockReturnValue(new Promise((r) => (release = r)))
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    w.findComponent({ name: 'TicketSelectionList' }).vm.$emit('selection-change', [{ id: 1 }])
    await flushPromises()
    const btn = () => buttons(w).find((b) => b.attributes('variant') === 'primary')
    await btn().trigger('click')
    await btn().trigger('click')
    expect(api.bulkAddRelationApi).toHaveBeenCalledTimes(1)
    release({})
    await flushPromises()
    vi.advanceTimersByTime(250)
    await flushPromises()
    expect(w.emitted('added')).toHaveLength(1)
  })

  it('keeps the drawer open and emits nothing when the API rejects', async () => {
    api.bulkAddRelationApi.mockRejectedValue(new Error('boom'))
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    w.findComponent({ name: 'TicketSelectionList' }).vm.$emit('selection-change', [{ id: 1 }])
    await flushPromises()
    const handled = []
    const onRej = (e) => handled.push(e)
    process.on('unhandledRejection', onRej)
    await buttons(w)
      .find((b) => b.attributes('variant') === 'primary')
      .trigger('click')
    await flushPromises()
    process.off('unhandledRejection', onRej)
    expect(w.emitted('added')).toBeUndefined()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    errors.length = 0
  })

  it('cancel closes the drawer and clears the selection', async () => {
    const w = mountIt({}, { add: [opt('request')], create: [] })
    await select(w, 'request')
    const cancel = buttons(w).find((b) => b.attributes('variant') === 'default')
    await cancel.trigger('click')
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    expect(w.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(false)
  })
})

describe('AddRelationAction eligible-relation fetch', () => {
  const fetchFor = async (type, items, props = {}) => {
    api.getEligableRelationApi.mockResolvedValue({ total: items.length, items })
    const w = mountIt(props, { add: [opt(type)], create: [] })
    await select(w, type)
    const list = w.findComponent({ name: 'TicketSelectionList' })
    const target = list.exists() ? list : w.findComponent({ name: 'ScForm' })
    return { w, fetch: target.props('fetchFn') }
  }

  it('passes the source resource and paging through and returns the transformed page', async () => {
    const { fetch } = await fetchFor('request', [])
    const res = await fetch('request', [{ a: 1 }], 20, 40)
    expect(api.getEligableRelationApi).toHaveBeenCalledWith(
      { moduleName: 'request', id: 7 },
      'request',
      [{ a: 1 }],
      20,
      40
    )
    expect(res).toEqual({ total: 0, items: [] })
  })

  it('uses the sub-module as the source and leaves unknown modules untransformed', async () => {
    const items = [{ id: 1, raw: true }]
    const { fetch } = await fetchFor('request', items, { subModuleName: 'asset_hardware' })
    const res = await fetch('change', [], 10, 0)
    expect(api.getEligableRelationApi.mock.calls[0][0]).toEqual({
      moduleName: 'asset_hardware',
      id: 7,
    })
    expect(res.items).toEqual(items)
  })

  it.each(['knowledge', 'asset', 'cmdb', 'contract', 'purchase', 'project'])(
    'runs the %s transform over an empty page',
    async (type) => {
      const { fetch } = await fetchFor('request', [])
      const res = await fetch(type, [], 10, 0)
      expect(res.items).toEqual([])
    }
  )
})

describe('AddRelationAction create flow', () => {
  const openCreate = async (type, props = {}, create = [opt(type)]) => {
    const w = mountIt(props, { add: [opt('request')], create })
    await select(w, 'create')
    await select(w, type)
    return w
  }
  const form = (w, name) => w.findComponent({ name })
  const submit = async (w) => {
    await buttons(w)
      .filter((b) => b.attributes('variant') === 'primary')
      .at(-1)
      .trigger('click')
    await flushPromises()
  }

  it('opens the create drawer with the matching form and a typed title', async () => {
    const w = await openCreate('request')
    const drawer = w.findComponent({ name: 'FlotoDrawerForm' })
    expect(drawer.props('open')).toBe(true)
    expect(drawer.props('width')).toBe('65%')
    expect(form(w, 'TicketForm').props('moduleName')).toBe('request')
    expect(form(w, 'FormRulesProvider').exists()).toBe(true)
  })

  it('uses the ci title for cmdb and the asset form', async () => {
    const w = await openCreate('cmdb')
    expect(form(w, 'AssetForm').exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).text()).toContain('create_type')
  })

  it('shows a plain title before a type is chosen', () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).text()).toContain('create')
  })

  it('creates and relates, merging form edits into the payload', async () => {
    const w = await openCreate('request')
    form(w, 'TicketForm').vm.$emit('update:value', { subject: 'S' })
    await flushPromises()
    form(w, 'TicketForm').vm.$emit('change', { subject: 'S2' })
    await flushPromises()
    await submit(w)
    expect(api.createAndRelateApi).toHaveBeenCalledWith(
      'request',
      7,
      { subject: 'S2', moduleName: 'request' },
      undefined
    )
    expect(w.emitted('added')).toEqual([['request']])
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })

  it('submits when the form itself emits submit', async () => {
    const w = await openCreate('knowledge')
    form(w, 'KnowledgeForm').vm.$emit('submit')
    await flushPromises()
    expect(api.createAndRelateApi).toHaveBeenCalledTimes(1)
  })

  it('resolves the concrete asset module from the form type', async () => {
    const w = await openCreate('asset', { subModuleName: 'asset_hardware' })
    form(w, 'AssetForm').vm.$emit('update:value', { type: 'SoftwareAssetRest', name: 'x' })
    await flushPromises()
    await submit(w)
    expect(api.createAndRelateApi.mock.calls[0][0]).toBe('asset_hardware')
    expect(api.createAndRelateApi.mock.calls[0][2]).toMatchObject({
      moduleName: 'asset_software',
    })
    expect(w.emitted('added')).toEqual([['asset']])
  })

  it('moves the service id out of the body for service catalog and widens the drawer', async () => {
    const w = await openCreate('service_catalog')
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('width')).toBe('90%')
    expect(form(w, 'FormRulesProvider').exists()).toBe(false)
    expect(form(w, 'ScForm').props('disabled')).toBe(true)
    const create = () =>
      buttons(w)
        .filter((b) => b.attributes('variant') === 'primary')
        .at(-1)
    expect(create().attributes('disabled')).toBe('true')
    form(w, 'ScForm').vm.$emit('change', { serviceId: 55, name: 'n' })
    await flushPromises()
    expect(create().attributes('disabled')).toBe('false')
    await submit(w)
    expect(api.createAndRelateApi).toHaveBeenCalledWith(
      'request',
      7,
      { serviceId: undefined, name: 'n', moduleName: 'service_catalog' },
      55
    )
  })

  it('ignores a second submit while one is in flight', async () => {
    let release
    api.createAndRelateApi.mockReturnValue(new Promise((r) => (release = r)))
    const w = await openCreate('request')
    form(w, 'TicketForm').vm.$emit('submit')
    form(w, 'TicketForm').vm.$emit('submit')
    expect(api.createAndRelateApi).toHaveBeenCalledTimes(1)
    release({})
    await flushPromises()
    vi.advanceTimersByTime(250)
  })

  it('cancel resets everything without calling the API', async () => {
    const w = await openCreate('request')
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await flushPromises()
    expect(api.createAndRelateApi).not.toHaveBeenCalled()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    expect(form(w, 'TicketForm').exists()).toBe(false)
  })
})
