/**
 * Test type: Integration (view) — template-list.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick } from 'vue'

const apiMocks = vi.hoisted(() => ({
  searchTemplatesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  saveTemplateApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateTemplateApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteTemplateApi: vi.fn().mockResolvedValue({}),
  getTemplateByIdApi: vi.fn().mockImplementation((id) => Promise.resolve({ id, name: 'B' })),
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => apiMocks)

const catalogApiMocks = vi.hoisted(() => ({
  getServiceCatalogsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 10, name: 'Laptop Request' },
      { id: 20, name: 'VPN Access' },
    ],
    total: 2,
  }),
}))
vi.mock('@modules/service-catalog/service-catalog-api', () => catalogApiMocks)

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ qual: q })),
  buildNameFilterQuery: vi.fn((s) => ({ name: s })),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('../../components/template-list-table-row.vue', () => ({
  default: { name: 'TemplateListTableRow', template: '<tr />' },
}))

vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div class="stub-ListTable" />' },
}))

const fetchProvidersMock = vi.hoisted(() => vi.fn().mockResolvedValue([]))
vi.mock('@/state/digital-signature', () => ({
  useDigitalSignatureStore: () => ({
    providers: [],
    fetchProviders: fetchProvidersMock,
  }),
}))

import emitter from '@utils/emitter'
import TemplateList from '../template-list.vue'

function build(initialPath = '/') {
  setActivePinia(createPinia())
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      {
        path: '/builder',
        name: 'digital-signature-template-builder',
        component: { template: '<div />' },
      },
    ],
  })
  router.push(initialPath)
  return { router, mountInst: mount(TemplateList, { global: { plugins: [router] } }) }
}

describe('template-list (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // history.state for currentModule resolution
    Object.defineProperty(window.history, 'state', { value: {}, writable: true })
  })

  it('mounts with default currentModule = request', async () => {
    const { mountInst: wrapper } = build()
    await nextTick()
    expect(wrapper.vm.currentModule).toBe('request')
  })

  it('honours window.history.state.module on mount', async () => {
    Object.defineProperty(window.history, 'state', {
      value: { module: 'change' },
      writable: true,
    })
    const { mountInst: wrapper } = build()
    await nextTick()
    expect(wrapper.vm.currentModule).toBe('change')
  })

  it('createTemplate / updateTemplate / deleteTemplate delegate to API', async () => {
    const { mountInst: wrapper } = build()
    await wrapper.vm.createTemplate({ name: 'A' })
    await wrapper.vm.updateTemplate({ id: 1, name: 'B' })
    await wrapper.vm.deleteTemplate({ id: 99 })
    expect(apiMocks.saveTemplateApi).toHaveBeenCalledWith({ name: 'A' })
    expect(apiMocks.updateTemplateApi).toHaveBeenCalledWith({ id: 1, name: 'B' })
    expect(apiMocks.deleteTemplateApi).toHaveBeenCalledWith(99)
  })

  it('getTemplates calls API with module + qualification', async () => {
    const { mountInst: wrapper } = build()
    wrapper.vm.searchTerm = 'foo'
    wrapper.vm.currentModule = 'change'
    await wrapper.vm.getTemplates(50, 0, 'name')
    expect(apiMocks.searchTemplatesApi).toHaveBeenCalledWith(
      expect.objectContaining({ module: 'change' }),
      50,
      0,
      'name'
    )
  })

  it('openHelp emits event and broadcasts via emitter', () => {
    const { mountInst: wrapper } = build()
    wrapper.vm.openHelp()
    expect(wrapper.emitted('open-help')).toBeTruthy()
    expect(emitter.emit).toHaveBeenCalledWith('digital-signature:help:open')
  })

  it('exposes 5 columns including action (non-service_catalog module)', () => {
    const { mountInst: wrapper } = build()
    const keys = wrapper.vm.columns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'provider', 'enabled', 'action'])
  })

  it('adds serviceCatalogName column when module is service_catalog (Bug 42794)', async () => {
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    await nextTick()
    const keys = wrapper.vm.columns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'description',
      'serviceCatalogName',
      'provider',
      'enabled',
      'action',
    ])
  })

  it('getTemplates enriches items with serviceCatalogName for service_catalog module', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValueOnce({
      items: [
        { id: 1, name: 'SR-A', serviceCatalogId: 10 },
        { id: 2, name: 'SR-B', serviceCatalogId: 20 },
        { id: 3, name: 'SR-none', serviceCatalogId: 0 },
      ],
      total: 3,
    })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    const result = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(catalogApiMocks.getServiceCatalogsApi).toHaveBeenCalled()
    expect(result.items.map((i) => i.serviceCatalogName)).toEqual([
      'Laptop Request',
      'VPN Access',
      '',
    ])
  })

  it('does NOT fetch service catalogs for non-service_catalog modules', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'R-A' }],
      total: 1,
    })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'request'
    const result = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(catalogApiMocks.getServiceCatalogsApi).not.toHaveBeenCalled()
    expect(result.items[0]).not.toHaveProperty('serviceCatalogName')
  })

  it('caches the catalog map across getTemplates calls', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValue({
      items: [{ id: 1, name: 'SR-A', serviceCatalogId: 10 }],
      total: 1,
    })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    await wrapper.vm.getTemplates(50, 0, 'name')
    await wrapper.vm.getTemplates(50, 0, 'name')
    expect(catalogApiMocks.getServiceCatalogsApi).toHaveBeenCalledTimes(1)
  })

  it('falls back to empty serviceCatalogName when catalog fetch fails', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'SR-A', serviceCatalogId: 10 }],
      total: 1,
    })
    catalogApiMocks.getServiceCatalogsApi.mockRejectedValueOnce(new Error('boom'))
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    const result = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(result.items[0].serviceCatalogName).toBe('')
  })

  it('caches the miss for an unknown id — no perpetual refetch', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValue({
      items: [{ id: 1, name: 'SR-A', serviceCatalogId: 777 }],
      total: 1,
    })
    catalogApiMocks.getServiceCatalogsApi.mockResolvedValue({
      items: [{ id: 10, name: 'Laptop Request' }],
      total: 1,
    })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    const first = await wrapper.vm.getTemplates(50, 0, 'name')
    const second = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(first.items[0].serviceCatalogName).toBe('')
    expect(second.items[0].serviceCatalogName).toBe('')
    expect(catalogApiMocks.getServiceCatalogsApi).toHaveBeenCalledTimes(1)
  })

  it('handles a response with no items array for service_catalog', async () => {
    apiMocks.searchTemplatesApi.mockResolvedValueOnce({ total: 0 })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    const result = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(result.items).toEqual([])
  })

  it('refetches catalog map when an unknown catalog id appears', async () => {
    apiMocks.searchTemplatesApi
      .mockResolvedValueOnce({
        items: [{ id: 1, name: 'SR-A', serviceCatalogId: 10 }],
        total: 1,
      })
      .mockResolvedValueOnce({
        items: [{ id: 2, name: 'SR-C', serviceCatalogId: 99 }],
        total: 1,
      })
    catalogApiMocks.getServiceCatalogsApi
      .mockResolvedValueOnce({ items: [{ id: 10, name: 'Laptop Request' }], total: 1 })
      .mockResolvedValueOnce({
        items: [
          { id: 10, name: 'Laptop Request' },
          { id: 99, name: 'New Catalog' },
        ],
        total: 2,
      })
    const { mountInst: wrapper } = build()
    wrapper.vm.currentModule = 'service_catalog'
    await wrapper.vm.getTemplates(50, 0, 'name')
    const second = await wrapper.vm.getTemplates(50, 0, 'name')
    expect(catalogApiMocks.getServiceCatalogsApi).toHaveBeenCalledTimes(2)
    expect(second.items[0].serviceCatalogName).toBe('New Catalog')
  })
})

/** The toolbar, module tabs and list slot, none of which the global stub renders. */
describe('template-list slots', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  let listItems = []

  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['columns', 'fetchFn', 'createFn', 'updateFn', 'deleteFn'],
    template: `
      <div class="crud">
        <slot name="add-controls" :create="create" :refresh-list="refreshList" />
        <slot name="list-items" :items="items" :update="update" :activate-item="activateItem" />
        <slot name="form" />
      </div>
    `,
    setup: () => ({
      create,
      refreshList,
      items: listItems,
      update: vi.fn(),
      activateItem: vi.fn(),
    }),
  }

  const slotStubs = () => ({
    FlotoCrudContainer: crudStub,
    FlotoFixedView: {
      name: 'FlotoFixedView',
      props: { noHeight: { type: Boolean, default: false } },
      template: '<div class="ffv"><slot /></div>',
    },
    FlotoScrollView: { template: '<div><slot /></div>' },
    ListTable: {
      name: 'ListTable',
      props: ['columns', 'resourceName', 'items'],
      template: '<div class="lt"><slot name="row" :item="{ id: 1 }" /></div>',
    },
    MInput: {
      name: 'MInput',
      props: { modelValue: { type: String, default: '' } },
      emits: ['update:modelValue', 'enterKey'],
      template: '<div class="inp" v-bind="$attrs"><slot name="prefix" /></div>',
    },
    MTab: {
      name: 'MTab',
      props: { activeKey: { type: String, default: '' } },
      emits: ['update:activeKey', 'change'],
      template: '<div class="tabs"><slot /></div>',
    },
    MTabPane: { name: 'MTabPane', props: ['tab'], template: '<div class="pane" />' },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const buildSlots = (opts = {}) => {
    listItems = opts.items === undefined ? [{ id: 1 }] : opts.items
    setActivePinia(createPinia())
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        {
          path: '/builder',
          name: 'digital-signature-template-builder',
          component: { template: '<div />' },
        },
      ],
    })
    router.push('/')
    return {
      router,
      wrapper: mount(TemplateList, { global: { plugins: [router], stubs: slotStubs() } }),
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(window.history, 'state', { value: {}, writable: true })
  })

  it('updates the search term from the search box v-model', async () => {
    const { wrapper } = buildSlots()

    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'nda')

    expect(wrapper.vm.searchTerm).toBe('nda')
  })

  it('refreshes on enter in the search box', async () => {
    const { wrapper } = buildSlots()

    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')

    expect(refreshList).toHaveBeenCalled()
  })

  it('opens the help panel as an event and on the bus', async () => {
    const { wrapper } = buildSlots()

    await wrapper.find('button[aria-label="help"]').trigger('click')

    expect(wrapper.emitted('open-help')).toHaveLength(1)
    expect(emitter.emit).toHaveBeenCalledWith('digital-signature:help:open')
  })

  it('refreshes from the refresh button', async () => {
    const { wrapper } = buildSlots()

    await wrapper.find('button[aria-label="refresh"]').trigger('click')

    expect(refreshList).toHaveBeenCalled()
  })

  it('navigates to the builder for the current module', async () => {
    const { wrapper, router } = buildSlots()
    const push = vi.spyOn(router, 'push')
    const buttons = wrapper.findAll('button')

    await buttons[buttons.length - 1].trigger('click')

    expect(push).toHaveBeenCalledWith({
      name: 'digital-signature-template-builder',
      state: { module: 'request' },
    })
  })

  it('offers the five supported module tabs', () => {
    const { wrapper } = buildSlots()
    expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(5)
    expect(wrapper.findComponent({ name: 'MTab' }).props('activeKey')).toBe('request')
  })

  it('switches module from the tab v-model and refreshes on change', async () => {
    const { wrapper } = buildSlots()
    const tab = wrapper.findComponent({ name: 'MTab' })

    await tab.vm.$emit('update:activeKey', 'purchase')
    expect(wrapper.vm.currentModule).toBe('purchase')

    await tab.vm.$emit('change')
    expect(refreshList).toHaveBeenCalled()
  })

  it('renders the table with a row per template', () => {
    const { wrapper } = buildSlots()
    expect(wrapper.findComponent({ name: 'ListTable' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'TemplateListTableRow' }).exists()).toBe(true)
  })

  it('lets the view size itself when there are rows, and fill when there are none', () => {
    expect(
      buildSlots({ items: [{ id: 1 }] })
        .wrapper.findComponent({ name: 'FlotoFixedView' })
        .props('noHeight')
    ).toBe(true)
    expect(
      buildSlots({ items: [] }).wrapper.findComponent({ name: 'FlotoFixedView' }).props('noHeight')
    ).toBe(false)
  })
})
