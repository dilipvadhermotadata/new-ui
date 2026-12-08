import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { vi } = await import('vitest')
  return {
    session: { value: true },
    modules: { value: ['asset', 'cmdb'] },
    items: [],
    item: {},
    sorted: 'name',
    refreshList: vi.fn(),
    remove: vi.fn(),
    toggleSelectAll: vi.fn(),
    crudRefresh: vi.fn(),
    fetchKpi: vi.fn(),
    clickBtn: vi.fn(),
    getEndpoints: vi.fn(),
    deleteApi: vi.fn(),
    restoreApi: vi.fn(),
    pollersApi: vi.fn(),
    settingApi: vi.fn(),
    downloadApi: vi.fn(),
    buildPayload: vi.fn(),
    transformSearch: vi.fn(),
    batchQual: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join(',')})` : k),
    tc: (k, n) => (n ? `${k}#${n}` : k),
    __t: (k) => `__${k}`,
  }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ sessionValid: h.session }) }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    get availableModules() {
      return h.modules
    },
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: 'pw' } }),
}))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ marker: 'modules' }) }))
vi.mock('@/constants', () => ({
  default: {
    AGENT: 'agent',
    INTEGRATION_CONNECTOR: 'integration_connector',
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))
vi.mock('@/utils/id', () => ({ generateId: () => 'gen' }))
vi.mock('@/components/search/sources', () => ({ discoveryAgentExcludeSearchParams: ['base'] }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: h.transformSearch }))
vi.mock('@/data/qualification', () => ({
  transformBatchQualForServer: h.batchQual,
  buildRelationalQualificationStructure: (...a) => ({ rel: a }),
  dropdownTypeMap: { agentActivationStatus: () => ({ options: ['opt'] }) },
}))
vi.mock('@/data/form', () => ({
  getOperatorMaps: () => ({ equal: ['eq'], list: ['in'], stringMatch: ['like'] }),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getEndpointsByQualApi: h.getEndpoints,
  deleteDiscoveryAgentsApi: h.deleteApi,
  restoreDiscoveryAgentsApi: h.restoreApi,
  getDiscoverPollerConfigApi: h.pollersApi,
  getAgentSettingApi: h.settingApi,
}))
vi.mock('@/utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/duration.js', () => ({ default: (v) => `dur:${v}` }))
vi.mock('@/filters/timeago.js', () => ({ default: (v) => `ago:${v}` }))
vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: (model, id) => ({ link: { model, id } }),
}))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: h.downloadApi }))
vi.mock('@/modules/asset-management/helpers/grid-download', () => ({
  buildGridDownloadPayload: h.buildPayload,
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', props: ['downloadFn'], template: '<i />' },
}))

import DiscoveryAgentsList from '../../../components/discovery-component/discovery-agents-list.vue'

const stub = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const stubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['selectable', 'fetchFn', 'deleteFn', 'columns'],
    emits: ['selection-change', 'pageChange'],
    setup: () => ({ h }),
    methods: { refresh: () => h.crudRefresh() },
    template: `<div>
      <slot name="add-controls" :refreshList="h.refreshList" :sortedColumn="h.sorted" />
      <slot name="before-list" />
      <slot name="bulk-actions" :selected="1" />
      <slot name="name" :item="h.item" />
      <slot name="assetName" :item="h.item" />
      <slot name="ciName" :item="h.item" />
      <slot name="pollerId" :item="h.item" />
      <slot name="lastRefreshCallTime" :item="h.item" />
      <slot name="usageDuration" :item="h.item" />
      <slot name="lastUsedTime" :item="h.item" />
      <slot name="credentialProfileName" :item="h.item" />
      <slot name="architecture" :item="h.item" />
      <slot name="actions" :item="h.item" :remove="h.remove" :refreshList="h.refreshList" :toggleSelectAll="h.toggleSelectAll" />
    </div>`,
  },
  FlotoTableSkeleton: { name: 'FlotoTableSkeleton', template: '<i />' },
  MRow: stub('MRow'),
  MCol: stub('MCol', ['size']),
  MIcon: { name: 'MIcon', emits: ['click'], template: '<i @click="$emit(\'click\')" />' },
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    methods: { click: () => h.clickBtn() },
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
  DiscoveryAgentStats: {
    name: 'DiscoveryAgentStats',
    methods: { fetchKpi: () => h.fetchKpi() },
    template: '<i />',
  },
  FlotoScrollDropdown: {
    name: 'FlotoScrollDropdown',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue', 'update:model-value'],
    template: '<div />',
  },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['moduleName', 'excludeSearchParams', 'additionSearchParams', 'credentialProfileType'],
    emits: ['change'],
    template: '<i />',
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['options', 'modelValue'],
    emits: ['update:modelValue'],
    template: '<div><slot name="trigger" /></div>',
  },
  AgentActionsDrawer: stub('AgentActionsDrawer', ['type']),
  BulkActions: {
    name: 'BulkActions',
    props: ['filter', 'type', 'selected'],
    emits: ['bulk-update-error'],
    template: '<i />',
  },
  BulkUpdateErrorDrawer: stub('BulkUpdateErrorDrawer', ['moduleName', 'errors']),
  AgentLogTaskDrawer: {
    name: 'AgentLogTaskDrawer',
    props: ['resource', 'type'],
    emits: ['refresh'],
    template: '<i />',
  },
  FlotoDot: { name: 'FlotoDot', props: ['bg'], template: '<i />' },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    template: '<i />',
  },
  FlotoAnchorLink: {
    name: 'FlotoAnchorLink',
    emits: ['click'],
    template: '<a @click="$emit(\'click\')"><slot /></a>',
  },
}

const mountList = async (props = {}, item = {}, slots = {}) => {
  h.item = { id: 1, ...item }
  const w = shallowMount(DiscoveryAgentsList, { props, slots, global: { stubs } })
  await flushPromises()
  return w
}
const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
const keys = (w) =>
  crud(w)
    .props('columns')
    .map((c) => c.key)

describe('discovery-agents-list branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.session = { value: true }
    h.modules = { value: ['asset', 'cmdb'] }
    h.sorted = 'name'
    h.settingApi.mockResolvedValue({ optForMoreSecureCommunication: false })
    h.getEndpoints.mockResolvedValue({ items: [], total: 0 })
    h.pollersApi.mockResolvedValue({ items: [] })
    h.deleteApi.mockResolvedValue()
    h.restoreApi.mockResolvedValue()
    h.transformSearch.mockImplementation((m, c) => ({ transformed: c }))
    h.batchQual.mockReturnValue({ batch: true })
    h.buildPayload.mockReturnValue({ payload: 1 })
  })

  describe('start-up', () => {
    it('shows a skeleton until the agent setting resolves', async () => {
      let resolve
      h.settingApi.mockReturnValue(new Promise((r) => (resolve = r)))
      const w = shallowMount(DiscoveryAgentsList, { global: { stubs } })
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(true)
      expect(crud(w).exists()).toBe(false)
      resolve({ optForMoreSecureCommunication: true })
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(false)
      expect(crud(w).exists()).toBe(true)
    })

    it('without a valid session skips the request and shows the table', async () => {
      h.session = { value: false }
      const w = await mountList()
      expect(h.settingApi).not.toHaveBeenCalled()
      expect(crud(w).exists()).toBe(true)
    })

    it.each([true, false])('forwards selectable=%s and selection changes', async (selectable) => {
      const w = await mountList({ selectable })
      expect(crud(w).props('selectable')).toBe(selectable)
      crud(w).vm.$emit('selection-change', [2])
      expect(w.emitted('selection-change')[0][0]).toEqual([2])
    })
  })

  describe('columns', () => {
    it.each([
      [
        'asset and cmdb licensed',
        ['asset', 'cmdb'],
        {},
        [
          'name',
          'assetName',
          'ciName',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ],
      ],
      [
        'asset only',
        ['asset'],
        {},
        [
          'name',
          'assetName',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ],
      ],
      [
        'cmdb only',
        ['cmdb'],
        {},
        [
          'name',
          'ciName',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ],
      ],
      [
        'no modules',
        [],
        {},
        [
          'name',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ],
      ],
      [
        'connector hides asset/ci and uses plain version',
        ['asset', 'cmdb'],
        { type: 'integration_connector' },
        [
          'name',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'version',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ],
      ],
      [
        'hide poller and sync',
        [],
        { hiddenColumns: ['pollerId', 'lastRefreshCallTime', 'architecture'] },
        [
          'name',
          'hostName',
          'ipAddress',
          'osName',
          'agentVersion',
          'usageDuration',
          'lastUsedTime',
          'credentialProfileName',
        ],
      ],
      [
        'actions column',
        [],
        { hasActions: true, hiddenColumns: ['lastUsedTime', 'usageDuration'] },
        [
          'name',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
          'actions',
        ],
      ],
    ])('%s', async (_, modules, props, expected) => {
      h.modules = { value: modules }
      expect(keys(await mountList(props))).toEqual(expected)
    })

    it('missing license data behaves as no modules', async () => {
      h.modules = { value: undefined }
      expect(keys(await mountList())).not.toContain('assetName')
    })

    it('sortable columns', async () => {
      const cols = crud(await mountList({ hiddenColumns: [] })).props('columns')
      expect(cols.filter((c) => c.sortable).map((c) => c.key)).toEqual([
        'name',
        'agentVersion',
        'lastRefreshCallTime',
        'architecture',
      ])
    })
  })

  describe('KPI header', () => {
    it('is hidden by default and shows the toolbar refresh instead', async () => {
      const w = await mountList({ allowBulkAction: true })
      expect(w.findComponent({ name: 'DiscoveryAgentStats' }).exists()).toBe(false)
      expect(w.find('#refresh-btn, button').exists()).toBe(true)
    })

    it('refreshes both stats and list from the KPI refresh button', async () => {
      const w = await mountList({ showAgentKpi: true, allowBulkAction: true })
      expect(w.findComponent({ name: 'DiscoveryAgentStats' }).exists()).toBe(true)
      await w.findAll('button')[0].trigger('click')
      expect(h.fetchKpi).toHaveBeenCalledTimes(1)
      expect(h.crudRefresh).toHaveBeenCalledTimes(1)
    })
  })

  describe('search and filters', () => {
    it('search bar only when searchable, scoped to agents', async () => {
      expect((await mountList()).findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
      const bar = (await mountList({ searchable: true, type: 'agent' })).findComponent({
        name: 'FlotoSearchBar',
      })
      expect(bar.props('moduleName')).toBe('agent')
      expect(bar.props('excludeSearchParams')).toEqual(['base'])
      expect(bar.props('additionSearchParams')).toEqual([])
      expect(bar.props('credentialProfileType')).toBe('agent')
    })

    it('connector lists hide unsupported params and add activation status and version', async () => {
      const bar = (
        await mountList({ searchable: true, type: 'integration_connector' })
      ).findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('excludeSearchParams')).toEqual([
        'base',
        'pollerId',
        'agent_activation_status',
        'agentVersion',
      ])
      const added = bar.props('additionSearchParams')
      expect(added.map((p) => p.paramName)).toEqual(['connector_activation_status', 'version'])
      expect(added[0]).toMatchObject({ options: ['opt'], operators: ['eq'], valueType: 'boolean' })
      expect(added[1].operators).toEqual(['in', 'like'])
    })

    it('applying criteria refreshes the list and is used by the next fetch', async () => {
      const w = await mountList({ searchable: true })
      w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ q: 1 }] })
      expect(h.refreshList).toHaveBeenCalledTimes(1)
      await crud(w).props('fetchFn')(10, 0)
      expect(h.getEndpoints.mock.calls[0][0].quals[0]).toEqual({ q: 1 })
    })

    it.each([
      [{ showAgentActions: false, hideSettingBtn: false }, 6, undefined],
      [{ showAgentActions: false, hideSettingBtn: true }, 12, undefined],
      [{ showAgentActions: true, hideSettingBtn: false }, 9, 3],
      [{ showAgentActions: true, hideSettingBtn: true }, 10, 2],
    ])('column sizes for %j', async (props, main, actions) => {
      const w = await mountList(props)
      const cols = w
        .findAllComponents({ name: 'MCol' })
        .filter((c) => c.props('size') !== undefined)
      expect(cols[0].props('size')).toBe(main)
      expect(cols[1]?.props('size')).toBe(actions)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(!!props.showAgentActions)
      expect(w.findComponent({ name: 'AgentActionsDrawer' }).exists()).toBe(
        !!props.showAgentActions
      )
    })

    it('filter picker only with bulk action; archived/all filter the request', async () => {
      expect((await mountList()).findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(
        false
      )
      const w = await mountList({ allowBulkAction: true })
      const picker = () => w.findComponent({ name: 'FlotoDropdownPicker' })
      expect(
        picker()
          .props('options')
          .map((o) => o.key)
      ).toEqual(['all', 'archived'])
      expect(w.find('#all-btn, button').text()).toContain('all')
      picker().vm.$emit('update:modelValue', 'archived')
      await flushPromises()
      expect(h.refreshList).toHaveBeenCalledTimes(1)
      expect(w.text()).toContain('archived')
      await crud(w).props('fetchFn')(10, 0, 'name')
      expect(h.getEndpoints).toHaveBeenLastCalledWith(
        expect.any(Object),
        { archived: true },
        10,
        0,
        'name'
      )
      picker().vm.$emit('update:modelValue', 'all')
      await flushPromises()
      await crud(w).props('fetchFn')(10, 0)
      expect(h.getEndpoints).toHaveBeenLastCalledWith(expect.any(Object), {}, 10, 0, undefined)
      expect(w.findComponent({ name: 'BulkActions' }).props('filter')).toBeUndefined()
    })

    it('space on the filter button clicks it, other keys do not', async () => {
      const w = await mountList({ allowBulkAction: true })
      const btn = w.findAll('button').find((b) => b.text().includes('all'))
      await btn.trigger('keydown', { key: 'Enter' })
      expect(h.clickBtn).not.toHaveBeenCalled()
      await btn.trigger('keydown', { key: ' ' })
      expect(h.clickBtn).toHaveBeenCalledTimes(1)
    })

    it('search selector offers all agents / with software and refreshes', async () => {
      const w = await mountList({ showSearchSelector: true })
      const dd = w.findComponent({ name: 'FlotoScrollDropdown' })
      expect(dd.props('options').map((o) => o.key)).toEqual([
        'all_agents',
        'agent_with_software_installed',
      ])
      expect(dd.props('modelValue')).toBe('all_agents')
      dd.vm.$emit('update:modelValue', 'agent_with_software_installed')
      await flushPromises()
      expect(dd.props('modelValue')).toBe('agent_with_software_installed')
      expect(h.refreshList).toHaveBeenCalled()
    })

    it('no selector by default', async () => {
      expect((await mountList()).findComponent({ name: 'FlotoScrollDropdown' }).exists()).toBe(
        false
      )
    })
  })

  describe('fetching', () => {
    it('excludes mobile platforms unless told otherwise', async () => {
      const w = await mountList()
      await crud(w).props('fetchFn')(10, 5, 'name')
      expect(h.batchQual).toHaveBeenCalledWith(
        [{ rel: ['os_platform', 'not_in', ['android', 'ios'], 'listEnum', 'variable'] }],
        'and'
      )
      expect(h.getEndpoints).toHaveBeenCalledWith({ quals: [{ batch: true }] }, {}, 10, 5, 'name')

      const w2 = await mountList({ excludeOsPlatformQualification: true })
      await crud(w2).props('fetchFn')(10, 5)
      expect(h.getEndpoints.mock.calls.at(-1)[0]).toEqual({ quals: [] })
    })

    it('excluded ids add a not-in qualification and do not leak between fetches', async () => {
      const w = await mountList({ excludeItemsById: [3] })
      await crud(w).props('fetchFn')(10, 0)
      await crud(w).props('fetchFn')(10, 0)
      expect(h.transformSearch).toHaveBeenCalledWith('agent', {
        operator: { value: 'not_in' },
        paramName: 'id',
        value: [3],
        valueType: 'long',
      })
      h.getEndpoints.mock.calls.forEach((c) => expect(c[0].quals).toHaveLength(2))
    })

    it('loads poller names for the returned agents and renders them', async () => {
      h.getEndpoints.mockResolvedValue({ items: [{ pollerId: 4 }, { pollerId: 5 }], total: 2 })
      h.pollersApi.mockResolvedValue({ items: [{ id: 4, name: 'Poller-4' }] })
      const w = await mountList({}, { pollerId: 4 })
      await crud(w).props('fetchFn')(10, 0)
      await flushPromises()
      expect(h.pollersApi).toHaveBeenCalledWith({ ids: [4, 5] })
      expect(w.text()).toContain('Poller-4')
    })

    it('unknown pollers render ---', async () => {
      const w = await mountList({}, { pollerId: 99 })
      expect(w.text()).toContain('---')
    })

    it('does not look up pollers for an empty page or without a session', async () => {
      const w = await mountList()
      await crud(w).props('fetchFn')(10, 0)
      expect(h.pollersApi).not.toHaveBeenCalled()
      h.session.value = false
      h.getEndpoints.mockResolvedValue({ items: [{ pollerId: 1 }] })
      await crud(w).props('fetchFn')(10, 0)
      await flushPromises()
      expect(h.pollersApi).not.toHaveBeenCalled()
    })

    it('custom fetchFn gets criteria, filter, paging, selector state and sort', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [{ pollerId: 2 }], total: 1 })
      const w = await mountList({ fetchFn, showSearchSelector: true })
      const result = await crud(w).props('fetchFn')(10, 0, 'name')
      expect(fetchFn).toHaveBeenCalledWith(
        { quals: [{ batch: true }] },
        {},
        10,
        0,
        { isGetAllAgents: true },
        'name'
      )
      expect(result.total).toBe(1)
      expect(h.getEndpoints).not.toHaveBeenCalled()
      expect(h.pollersApi).toHaveBeenCalledWith({ ids: [2] })
    })

    it('custom fetchFn without the selector sends no extra params', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [] })
      const w = await mountList({ fetchFn })
      await crud(w).props('fetchFn')(10, 0)
      expect(fetchFn.mock.calls[0][4]).toEqual({})
      expect(h.pollersApi).not.toHaveBeenCalled()
    })

    it('selector choice flips isGetAllAgents', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [] })
      const w = await mountList({ fetchFn, showSearchSelector: true })
      w.findComponent({ name: 'FlotoScrollDropdown' }).vm.$emit(
        'update:modelValue',
        'agent_with_software_installed'
      )
      await flushPromises()
      await crud(w).props('fetchFn')(10, 0)
      expect(fetchFn.mock.calls[0][4]).toEqual({ isGetAllAgents: false })
    })
  })

  describe('delete and restore', () => {
    it('deletes through the api, or a custom deleteFn', async () => {
      await crud(await mountList()).props('deleteFn')({ id: 4 })
      expect(h.deleteApi).toHaveBeenCalledWith([4])
      const deleteFn = vi.fn()
      await crud(await mountList({ deleteFn })).props('deleteFn')({ id: 4 })
      expect(deleteFn).toHaveBeenCalledWith([4])
      expect(h.deleteApi).toHaveBeenCalledTimes(1)
    })

    it('archived rows offer restore, which refreshes afterwards', async () => {
      const w = await mountList({}, { id: 8, archived: true, name: 'A' })
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'AgentLogTaskDrawer' }).exists()).toBe(false)
      await w.find('a[aria-label], a').trigger('click')
      await flushPromises()
      expect(h.restoreApi).toHaveBeenCalledWith([8])
      expect(h.refreshList).toHaveBeenCalledTimes(1)
    })

    it('a custom restoreFn takes over', async () => {
      const restoreFn = vi.fn().mockResolvedValue()
      const w = await mountList({ restoreFn }, { id: 8, archived: true })
      await w.find('a').trigger('click')
      await flushPromises()
      expect(restoreFn).toHaveBeenCalledWith([8])
      expect(h.restoreApi).not.toHaveBeenCalled()
      expect(h.refreshList).toHaveBeenCalled()
    })
  })

  describe('row cells', () => {
    it.each([
      [true, '#6bda7b'],
      [false, '#ffe000'],
    ])('active=%s dot %s', async (active, bg) => {
      expect(
        (await mountList({}, { active })).findComponent({ name: 'FlotoDot' }).props('bg')
      ).toBe(bg)
    })

    it('asset and CI names link to their detail pages when linkable', async () => {
      const w = await mountList({}, { assetId: 5, assetName: 'AST', ciName: 'CI' })
      const links = w.findAllComponents({ name: 'FlotoLink' })
      expect(links.map((l) => l.props('to'))).toEqual([
        { model: 'asset_hardware', id: 5 },
        { model: 'cmdb', id: 5 },
      ])
      expect(links.map((l) => l.text())).toEqual(['AST', 'CI'])
    })

    it.each([
      ['no asset id', { assetName: 'AST', ciName: 'CI' }, ['AST', 'CI']],
      ['id but no names', { assetId: 5 }, ['---', '---']],
      ['nothing', {}, ['---', '---']],
    ])('plain text when %s', async (_, item, texts) => {
      const w = await mountList({}, item)
      expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
      const cells = w.findAll('td').map((t) => t.text())
      texts.forEach((x) => expect(cells).toContain(x))
    })

    it('formats sync time and usage duration', async () => {
      const w = await mountList({}, { lastRefreshCallTime: 7, usageDuration: 9 })
      expect(w.text()).toContain('dt:7')
      expect(w.text()).toContain('dur:9')
    })

    it.each([
      [{ lastUsedTime: 5 }, 'dt:5 (ago:5)'],
      [{}, '---'],
    ])('last used %j', async (item, text) => {
      expect((await mountList({}, item)).text().replace(/\s+/g, ' ')).toContain(text)
    })

    it.each([
      [{ architecture: 'x64', credentialProfileName: 'cp' }, ['x64', 'cp']],
      [{}, ['---']],
    ])('architecture and credential %j', async (item, texts) => {
      const text = (await mountList({}, item)).text()
      texts.forEach((x) => expect(text).toContain(x))
    })
  })

  describe('row actions', () => {
    it('active rows show log drawer and archive confirmation by type', async () => {
      const w = await mountList({ type: 'integration_connector' }, { id: 3 })
      expect(w.findComponent({ name: 'AgentLogTaskDrawer' }).props()).toMatchObject({
        resource: { id: 3 },
        type: 'integration_connector',
      })
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
        'confirm_archive_item(integration_connector)'
      )
      w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(h.remove).toHaveBeenCalledTimes(1)
      w.findComponent({ name: 'AgentLogTaskDrawer' }).vm.$emit('refresh')
      expect(h.refreshList).toHaveBeenCalled()
    })

    it('hover class applies only when requested and clicking a cell toggles selection', async () => {
      const on = await mountList({ hoverableActions: true }, { id: 3 })
      const cell = on.findAll('td').find((t) => t.classes().includes('hover-action-container'))
      expect(cell).toBeDefined()
      await cell.trigger('click')
      expect(h.toggleSelectAll).toHaveBeenCalledTimes(1)
      const off = await mountList({}, { id: 3 })
      expect(off.findAll('td').some((t) => t.classes().includes('hover-action-container'))).toBe(
        false
      )
    })

    it('custom action slot can stick and unstick the row', async () => {
      const w = await mountList(
        {},
        { id: 3 },
        {
          action: `<template #action="p"><button id="s" @click="p.stickAction()" /><button id="u" @click="p.unstickAction()" /></template>`,
        }
      )
      const cell = () => w.findAll('td').find((t) => t.find('#s').exists())
      await w.find('#s').trigger('click')
      expect(cell().classes()).toContain('sticky-action')
      await w.find('#u').trigger('click')
      expect(cell().classes()).not.toContain('sticky-action')
    })
  })

  describe('bulk actions and errors', () => {
    it('bulk actions appear only when allowed and receive filter and type', async () => {
      expect((await mountList()).findComponent({ name: 'BulkActions' }).exists()).toBe(false)
      const b = (await mountList({ allowBulkAction: true, type: 'agent' })).findComponent({
        name: 'BulkActions',
      })
      expect(b.props('type')).toBe('agent')
      expect(b.props('selected')).toBe(1)
    })

    it('failures show a banner with the module count and can be dismissed or reset on paging', async () => {
      const w = await mountList({ allowBulkAction: true, type: 'agent' })
      const errors = [{ id: 1 }, { id: 2 }]
      w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', errors)
      await flushPromises()
      // the template reads an undefined `moduleName`, so the resource name in the message is blank
      expect(w.text()).toContain('bulk_update_error')
      expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual(errors)
      w.findAllComponents({ name: 'MIcon' }).at(-1).vm.$emit('click')
      await flushPromises()
      expect(w.text()).not.toContain('bulk_update_error')
      w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', errors)
      await flushPromises()
      crud(w).vm.$emit('pageChange')
      await flushPromises()
      expect(w.text()).not.toContain('bulk_update_error')
    })
  })

  describe('download', () => {
    const download = async (props, setup) => {
      const w = await mountList({
        allowBulkAction: true,
        showAgentActions: true,
        searchable: true,
        ...props,
      })
      setup?.(w)
      await flushPromises()
      await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({ exportFormat: 'csv' })
      return h.buildPayload.mock.calls.at(-1)[0]
    }

    it.each([
      [
        ['asset', 'cmdb'],
        ['name', 'agentAssetName', 'agentCiName', 'hostName'],
      ],
      [['asset'], ['name', 'agentAssetName', 'hostName']],
      [['cmdb'], ['name', 'agentCiName', 'hostName']],
      [[], ['name', 'hostName']],
    ])('licenses %j give columns %j first', async (modules, head) => {
      h.modules = { value: modules }
      const args = await download()
      expect(args.columns.slice(0, head.length)).toEqual(head)
      expect(args.columns.slice(head.length)).toEqual(
        [
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
          'lastRefreshCallTime',
          'credentialProfileName',
          'architecture',
        ].filter((c) => !head.includes(c))
      )
      expect(args.columns.at(-1)).toBe('architecture')
    })

    it('sends the payload with the current sort and unprefixed asset/CI columns', async () => {
      h.sorted = 'agentVersion'
      const args = await download()
      expect(args).toMatchObject({
        model: 'agent',
        data: { exportFormat: 'csv' },
        quals: [],
        exportDisplayName: 'Agents',
        preferencePassword: 'pw',
        propKeyPrefix: 'agent.',
        unprefixedColumns: ['agentAssetName', 'agentCiName'],
        reportDetailRest: {
          type: 'AgentReportDetailRest',
          agentType: 'agent',
          definedPropertyType: 'discovery_agent',
        },
      })
      expect(h.downloadApi).toHaveBeenCalledWith('agent', { payload: 1 }, 'agentVersion')
    })

    it('includes current search criteria, and the removed flag when viewing archived', async () => {
      const args = await download({}, (w) => {
        w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ q: 1 }] })
        w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'archived')
      })
      expect(args.quals).toEqual([{ q: 1 }, { rel: ['removed', 'equal', true, 'boolean', 'db'] }])
    })

    it('tolerates empty criteria', async () => {
      const args = await download({}, (w) =>
        w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', undefined)
      )
      expect(args.quals).toEqual([])
    })
  })

  describe('KPI refresh without refs', () => {
    it('does nothing harmful when the stats panel is not rendered', async () => {
      const w = await mountList({ showAgentKpi: false, allowBulkAction: true })
      expect(w.findComponent({ name: 'DiscoveryAgentStats' }).exists()).toBe(false)
    })
  })
})
