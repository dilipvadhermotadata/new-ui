import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const mocks = vi.hoisted(() => ({
  searchContracts: vi.fn(),
  getVendors: vi.fn(),
  transformCriterias: vi.fn(),
  transformCriteria: vi.fn(),
  getModuleRoute: vi.fn(),
  fetchPage: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@/state/page', () => ({ usePageMethods: () => ({ fetchPage: mocks.fetchPage }) }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (...a) => mocks.transformCriterias(...a),
  transformSearchCriteriaForServer: (...a) => mocks.transformCriteria(...a),
}))
vi.mock('@/modules/contracts/contracts-api', () => ({
  searchContractsApi: (...a) => mocks.searchContracts(...a),
}))
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: (...a) => mocks.getVendors(...a),
}))
vi.mock('@/filters/datetime', () => ({ default: (v, _a, withTime) => `dt:${v}:${withTime}` }))

import ContractList from '../contract-list.vue'

const SLOTS = [
  'displayName',
  'contractTypeId',
  'contractStatus',
  'contractNumber',
  'activationStartTime',
  'activationEndTime',
  'renewalDate',
  'vendorId',
  'actions',
]
const refreshList = vi.fn()

const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'columns',
    'selectable',
    'usePadding',
  ],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    expose({ refresh: Container.refresh })
    return () =>
      h('div', [
        slots['add-controls']?.({ refreshList }),
        ...SLOTS.map((n) => h('div', { class: `slot-${n}` }, slots[n]?.({ item: Container.row }))),
        h('div', { class: 'slot-no-data' }, slots['no-data']?.()),
        h('div', { class: 'slot-default' }, slots.default?.({ marker: 'm' })),
      ])
  },
})
Container.refresh = vi.fn()

const emitter = (name, props, events) =>
  defineComponent({ name, props, emits: events, setup: () => () => h('div', { class: name }) })

const stubs = {
  FlotoCrudContainer: Container,
  FlotoSearchSelector: emitter('FlotoSearchSelector', ['value'], ['change']),
  FlotoSearchBar: emitter(
    'FlotoSearchBar',
    ['modelValue', 'defaultValue'],
    ['change', 'update:modelValue']
  ),
  ContractTypePicker: emitter('ContractTypePicker', ['modelValue', 'disabled'], []),
  ContractStatusPicker: emitter('ContractStatusPicker', ['modelValue', 'disabled'], []),
  ResourceListTitle: defineComponent({
    name: 'ResourceListTitle',
    props: ['name', 'subject', 'link'],
    setup: (p) => () => h('span', { class: 'rlt' }, p.subject),
  }),
  DetailEmptyState: defineComponent({
    name: 'DetailEmptyState',
    props: ['icon', 'title', 'subtitle'],
    setup: (p) => () => h('div', { class: 'empty', 'data-title': p.title, 'data-icon': p.icon }),
  }),
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div class="col"><slot /></div>' },
}

const mountList = (props = {}, row = {}, slotsArg = {}) => {
  Container.row = row
  return mount(ContractList, { props, slots: slotsArg, global: { stubs } })
}
const fetchOf = (w) => w.findComponent(Container).props('fetchFn')

describe('ContractList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.transformCriterias.mockImplementation((m, q) => ({ m, quals: [...(q || [])] }))
    mocks.transformCriteria.mockImplementation((m, c) => ({ built: c }))
    mocks.getModuleRoute.mockImplementation((m, a, o) => ({ m, a, o }))
    mocks.searchContracts.mockResolvedValue({ items: [], total: 0 })
    mocks.getVendors.mockResolvedValue({
      items: [{ id: 100, name: 'Acme', displayName: 'Acme Inc' }],
    })
  })

  it('fetches the page definition for the module on mount', () => {
    mountList({ moduleName: 'contract' })
    expect(mocks.fetchPage).toHaveBeenCalledWith('contract')
  })

  describe('cells', () => {
    it.each([
      ['contractNumber', 'CN-1', 'CN-1'],
      ['contractNumber', '', '---'],
      ['activationStartTime', 5, 'dt:5:false'],
      ['activationStartTime', 0, '---'],
      ['activationEndTime', 6, 'dt:6:false'],
      ['activationEndTime', null, '---'],
    ])('%s=%s renders "%s"', (key, value, text) => {
      const w = mountList({}, { [key]: value })
      expect(w.find(`.slot-${key}`).text()).toBe(text)
    })

    it('links the title to the contract view and shows subject', () => {
      const w = mountList({}, { id: 4, displayName: 'Support', name: 'n' })
      expect(w.find('.slot-displayName .rlt').text()).toBe('Support')
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('contract', 'view', { params: { id: 4 } })
    })

    it('passes type and status through to disabled pickers', () => {
      const w = mountList({}, { contractTypeId: 2, contractStatus: 3 })
      expect(w.findComponent(stubs.ContractTypePicker).props()).toMatchObject({ modelValue: 2 })
      expect(w.findComponent(stubs.ContractStatusPicker).props('modelValue')).toBe(3)
    })

    it.each([
      [['renewalDate'], false, true],
      [[], true, true],
      [['vendorId', 'renewalDate'], false, false],
    ])('hiddenColumns %j renders renewal=%s', (hiddenColumns, renewal) => {
      const w = mountList({ hiddenColumns }, { renewalDate: 9, vendorId: 100 })
      expect(w.find('.slot-renewalDate td').exists()).toBe(renewal)
      expect(w.find('.slot-vendorId td').exists()).toBe(!hiddenColumns.includes('vendorId'))
      if (renewal) expect(w.find('.slot-renewalDate').text()).toBe('dt:9:false')
    })

    it('shows a dash for a renewal date that is missing', () => {
      const w = mountList({ hiddenColumns: [] }, { renewalDate: null })
      expect(w.find('.slot-renewalDate').text()).toBe('---')
    })

    it.each([
      ['no vendor id', {}, '---'],
      ['unknown vendor', { vendorId: 5 }, '---'],
    ])('vendor cell for %s', (_n, row, text) => {
      const w = mountList({ hiddenColumns: [] }, row)
      expect(w.find('.slot-vendorId').text()).toBe(text)
    })

    it('shows "name: displayName" once vendors are fetched', async () => {
      mocks.searchContracts.mockResolvedValue({ items: [{ vendorId: 100 }], total: 1 })
      const w = mountList({ hiddenColumns: [] }, { vendorId: 100 })
      await fetchOf(w)(10, 0)
      await flushPromises()
      expect(w.find('.slot-vendorId').text()).toBe('Acme: Acme Inc')
      expect(mocks.getVendors).toHaveBeenCalledWith({ ids: [100] })
    })
  })

  describe('columns', () => {
    const keys = (props) =>
      mountList(props)
        .findComponent(Container)
        .props('columns')
        .map((c) => c.key)

    it('hides the renewal date by default and shows vendor', () => {
      const k = keys({})
      expect(k).not.toContain('renewalDate')
      expect(k).toContain('vendorId')
    })

    it.each([
      [{ hiddenColumns: [] }, 'renewalDate', true],
      [{ hiddenColumns: ['vendorId'] }, 'vendorId', false],
      [{ hasActions: true }, 'actions', true],
      [{ hasActions: false }, 'actions', false],
    ])('%j -> %s present: %s', (props, key, present) => {
      expect(keys(props).includes(key)).toBe(present)
    })
  })

  describe('fetching', () => {
    it('calls the contracts api and skips vendors for an empty page', async () => {
      const w = mountList({ moduleName: 'contract' })
      const res = await fetchOf(w)(10, 20)
      expect(res).toEqual({ items: [], total: 0 })
      expect(mocks.searchContracts).toHaveBeenCalledWith(
        'contract',
        { m: 'contract', quals: [] },
        10,
        20
      )
      expect(mocks.getVendors).not.toHaveBeenCalled()
    })

    it('looks up vendors of the returned page', async () => {
      mocks.searchContracts.mockResolvedValue({ items: [{ vendorId: 1 }, { vendorId: 2 }] })
      const w = mountList({})
      await fetchOf(w)(10, 0)
      expect(mocks.getVendors).toHaveBeenCalledWith({ ids: [1, 2] })
    })

    it('excludes selected ids with a not_in qualification', async () => {
      const w = mountList({ excludeItemsById: [3, 4] })
      await fetchOf(w)(10, 0)
      expect(mocks.transformCriteria).toHaveBeenCalledWith('contract', {
        operator: { value: 'not_in' },
        paramName: 'id',
        value: [3, 4],
        valueType: 'long',
      })
      expect(mocks.searchContracts.mock.calls[0][1].quals).toHaveLength(1)
    })

    it('uses a custom fetchFn instead of the contracts api', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [] })
      const w = mountList({ fetchFn })
      await fetchOf(w)(1, 2)
      expect(fetchFn).toHaveBeenCalledWith('contract', { m: 'contract', quals: [] }, 1, 2)
      expect(mocks.searchContracts).not.toHaveBeenCalled()
    })
  })

  describe('searchable', () => {
    it('omits the controls and fetches immediately when not searchable', () => {
      const w = mountList({})
      expect(w.find('.FlotoSearchBar').exists()).toBe(false)
      expect(w.findComponent(Container).props('immediate')).toBe(true)
      expect(w.findComponent(Container).props('scrollable')).toBe(false)
    })

    it('shows heading, defers the first fetch and scrolls when searchable', () => {
      const w = mountList({ searchable: true })
      expect(w.find('h5').text()).toBe('contract:2')
      expect(w.findComponent(Container).props('immediate')).toBe(false)
      expect(w.findComponent(Container).props('scrollable')).toBe(true)
    })

    it('feeds the saved search into the search bar and refreshes the container', async () => {
      const w = mountList({ searchable: true })
      const quals = [{ q: 1 }]
      w.findComponent(stubs.FlotoSearchSelector).vm.$emit('change', {
        systemName: 'mine',
        qualifications: quals,
      })
      await flushPromises()
      expect(w.findComponent(stubs.FlotoSearchBar).props('defaultValue')).toEqual(quals)
      expect(Container.refresh).toHaveBeenCalledTimes(1)
    })

    it('does not refresh on saved-search change when not searchable', async () => {
      const w = mountList({ searchable: false })
      w.vm.$.setupState.currentSelectedSearch = { systemName: 'x' }
      await flushPromises()
      expect(Container.refresh).not.toHaveBeenCalled()
    })

    it.each([
      ['archived', true],
      ['mine', false],
    ])('search bar column for "%s" invisible=%s', async (systemName, invisible) => {
      const w = mountList({ searchable: true })
      w.findComponent(stubs.FlotoSearchSelector).vm.$emit('change', { systemName })
      await flushPromises()
      expect(w.findAll('.col')[1].classes('invisible')).toBe(invisible)
    })

    it('refreshes the list when the search bar changes', () => {
      const w = mountList({ searchable: true })
      w.findComponent(stubs.FlotoSearchBar).vm.$emit('change')
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('empty state and actions', () => {
    it('renders the illustrated empty state only when a title is given', () => {
      expect(mountList({}).find('.empty').exists()).toBe(false)
      const w = mountList({ emptyTitle: 'No contracts', emptyIcon: 'file' })
      expect(w.find('.empty').attributes()).toMatchObject({
        'data-title': 'No contracts',
        'data-icon': 'file',
      })
    })

    it('uses the default handshake icon', () => {
      expect(mountList({ emptyTitle: 'x' }).find('.empty').attributes('data-icon')).toBe(
        'handshake'
      )
    })

    it.each([
      [false, false],
      [true, true],
    ])('hoverableActions=%s -> class %s', (hoverableActions, has) => {
      const w = mountList({ hoverableActions }, { id: 1 })
      expect(w.find('.slot-actions td').classes('hover-action-container')).toBe(has)
    })

    it('sticks and unsticks rows via the action slot', async () => {
      let api
      const w = mountList({}, { id: 3 }, { action: (p) => ((api = p), h('i', { class: 'a' })) })
      api.stickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(true)
      api.unstickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(false)
    })

    it('re-emits selection-change, forwards default slot and refresh()', () => {
      const w = mountList({}, {}, { default: (p) => h('i', { class: 'd' }, p.marker) })
      expect(w.find('.d').text()).toBe('m')
      w.findComponent(Container).vm.$emit('selection-change', [1])
      expect(w.emitted('selection-change')[0]).toEqual([[1]])
      w.vm.refresh()
      expect(Container.refresh).toHaveBeenCalled()
    })
  })
})
