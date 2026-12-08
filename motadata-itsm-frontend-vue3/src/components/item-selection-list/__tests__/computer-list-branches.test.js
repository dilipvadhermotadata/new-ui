import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import Constants from '@constants'

const mocks = vi.hoisted(() => ({
  searchComputer: vi.fn(),
  getRemoteOffices: vi.fn(),
  getAgentSetting: vi.fn(),
  getPollers: vi.fn(),
  getModuleRoute: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.item}` : k), tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@components/search/sources', () => ({
  computerExcludeSearchParams: ['defaultExcluded'],
  endpointAgentIdSearchParams: () => [{ paramName: 'agentName' }],
}))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerApi: (...a) => mocks.searchComputer(...a),
}))
vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: (...a) => mocks.getRemoteOffices(...a),
}))
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: (...a) => mocks.getAgentSetting(...a),
  getDiscoverPollerConfigApi: (...a) => mocks.getPollers(...a),
}))

import ComputerList from '../computer-list.vue'

const SLOTS = [
  'name',
  'agentName',
  'hostName',
  'ipAddress',
  'pollerId',
  'osName',
  'agentVersion',
  'servicePack',
  'architecture',
  'loggedOnUser',
  'credentialProfileName',
  'patchEnabled',
  'healthType',
  'rebootRequired',
  'remoteOfficeId',
  'actions',
]
const remove = vi.fn()
const refreshList = vi.fn()

const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    expose({ refresh: Container.refresh })
    return () =>
      h('div', [
        slots['add-controls']?.({ refreshList }),
        h('div', { class: 'bulk' }, slots['bulk-actions']?.({ selected: 2 })),
        ...SLOTS.map((n) =>
          h('div', { class: `slot-${n}` }, slots[n]?.({ item: Container.row, remove }))
        ),
        h('div', { class: 'slot-default' }, slots.default?.({ marker: 'm' })),
      ])
  },
})
Container.refresh = vi.fn()

const leaf = (name, props = []) =>
  defineComponent({ name, props, setup: () => () => h('span', { class: name }) })

const stubs = {
  FlotoCrudContainer: Container,
  FlotoTableSkeleton: { template: '<div class="skeleton" />' },
  FlotoSearchBar: defineComponent({
    name: 'FlotoSearchBar',
    props: ['moduleName', 'excludeSearchParams', 'additionSearchParams'],
    emits: ['change'],
    setup: () => () => h('div', { class: 'search' }),
  }),
  ResourceListTitle: defineComponent({
    name: 'ResourceListTitle',
    props: ['name', 'link', 'internalLink'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'rlt' }, slots['before-title']?.()),
  }),
  FlotoDot: defineComponent({
    name: 'FlotoDot',
    props: ['bg'],
    setup: (p) => () => h('i', { class: 'dot', 'data-bg': p.bg }),
  }),
  FlotoUserDrawer: defineComponent({
    name: 'FlotoUserDrawer',
    props: ['userId'],
    setup: (p) => () => h('i', { class: 'user', 'data-id': p.userId }),
  }),
  FlotoDeleteBtn: defineComponent({
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    setup: (p) => () => h('button', { class: 'del', 'data-msg': p.message }),
  }),
  ArchitecturePicker: leaf('ArchitecturePicker', ['modelValue']),
  SystemHealthPicker: leaf('SystemHealthPicker', ['modelValue']),
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTag: { template: '<span class="tag"><slot /></span>' },
}

const mountList = async (props = {}, row = {}, slotsArg = {}) => {
  Container.row = row
  const w = mount(ComputerList, { props, slots: slotsArg, global: { stubs } })
  await flushPromises()
  return w
}

describe('ComputerList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAgentSetting.mockResolvedValue({ optForMoreSecureCommunication: true })
    mocks.searchComputer.mockResolvedValue({ items: [], total: 0 })
    mocks.getRemoteOffices.mockResolvedValue({ items: [{ id: 10, name: 'HQ' }] })
    mocks.getPollers.mockResolvedValue({ items: [{ id: 20, name: 'Poller-A' }] })
    mocks.getModuleRoute.mockImplementation((m, a, o) => ({ m, a, o }))
  })

  it('shows a skeleton until the agent settings load, then the list', async () => {
    let resolve
    mocks.getAgentSetting.mockReturnValue(new Promise((r) => (resolve = r)))
    Container.row = {}
    const w = mount(ComputerList, { global: { stubs } })
    expect(w.find('.skeleton').exists()).toBe(true)
    expect(w.findComponent(Container).exists()).toBe(false)
    resolve({ optForMoreSecureCommunication: false })
    await flushPromises()
    expect(w.find('.skeleton').exists()).toBe(false)
    expect(w.findComponent(Container).exists()).toBe(true)
  })

  describe('plain cells fall back to dashes', () => {
    it.each([
      ['agentName', 'a1'],
      ['hostName', 'h1'],
      ['ipAddress', '1.2.3.4'],
      ['osName', 'Win'],
      ['agentVersion', '1.0'],
      ['servicePack', 'SP1'],
      ['credentialProfileName', 'cred'],
      ['patchEnabled', 'yes'],
    ])('%s', async (key, value) => {
      const full = await mountList({}, { [key]: value })
      expect(full.find(`.slot-${key}`).text()).toBe(value)
      const empty = await mountList({}, { [key]: '' })
      expect(empty.find(`.slot-${key}`).text()).toBe('---')
    })
  })

  describe('name cell', () => {
    it.each([
      [true, '#6bda7b'],
      [false, '#ffe000'],
    ])('active=%s uses dot colour %s', async (active, color) => {
      const w = await mountList({}, { id: 3, name: 'ep', active })
      expect(w.find('.slot-name .dot').attributes('data-bg')).toBe(color)
    })

    it('links to the computer view for the current module', async () => {
      await mountList({ moduleName: Constants.PACKAGES_COMPUTERS }, { id: 3 })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('computer', 'view', {
        params: { id: 3, configType: Constants.PACKAGES_COMPUTERS },
      })
    })

    it.each([
      [false, true],
      [true, false],
    ])('disableRoute=%s -> internalLink=%s', async (disableRoute, internal) => {
      const w = await mountList({ disableRoute }, { id: 1 })
      expect(w.findComponent(stubs.ResourceListTitle).props('internalLink')).toBe(internal)
    })
  })

  describe('lookup cells', () => {
    it('resolves poller and remote office names after a fetch', async () => {
      const w = await mountList({}, { pollerId: 20, remoteOfficeId: 10 })
      expect(w.find('.slot-pollerId').text()).toBe('---')
      mocks.searchComputer.mockResolvedValue({
        items: [{ remoteOfficeId: 10, pollerId: 20 }],
        total: 1,
      })
      await w.findComponent(Container).props('fetchFn')(10, 0)
      await flushPromises()
      expect(w.find('.slot-pollerId').text()).toBe('Poller-A')
      expect(w.find('.slot-remoteOfficeId .tag').text()).toBe('HQ')
      expect(mocks.getRemoteOffices).toHaveBeenCalledWith({ ids: [10] }, undefined, undefined, {
        archived: true,
      })
      expect(mocks.getPollers).toHaveBeenCalledWith({ ids: [20] })
    })

    it('shows a dash for unknown pollers and nothing for unknown offices', async () => {
      const w = await mountList({}, { pollerId: 99, remoteOfficeId: 98 })
      expect(w.find('.slot-pollerId').text()).toBe('---')
      expect(w.find('.slot-remoteOfficeId .tag').text()).toBe('')
    })

    it.each([
      [true, 'yes'],
      [false, 'no'],
    ])('rebootRequired=%s -> %s', async (rebootRequired, text) => {
      const w = await mountList({}, { rebootRequired })
      expect(w.find('.slot-rebootRequired').text()).toBe(text)
    })

    it.each([
      [7, true],
      [undefined, false],
    ])('loggedOnUser=%s renders drawer=%s', async (loggedOnUser, drawer) => {
      const w = await mountList({}, { loggedOnUser })
      expect(w.find('.slot-loggedOnUser .user').exists()).toBe(drawer)
      if (!drawer) expect(w.find('.slot-loggedOnUser').text()).toBe('---')
    })

    it('passes architecture and health to disabled pickers', async () => {
      const w = await mountList({}, { architecture: 'x64', healthType: 'ok' })
      expect(w.findComponent(stubs.ArchitecturePicker).props('modelValue')).toBe('x64')
      expect(w.findComponent(stubs.SystemHealthPicker).props('modelValue')).toBe('ok')
    })
  })

  describe('fetching', () => {
    const fetchOf = (w) => w.findComponent(Container).props('fetchFn')

    it.each([
      [{}, {}],
      [{ excludedIds: [1] }, { excludedIds: [1] }],
      [{ ids: [2] }, { ids: [2] }],
      [{ includePlatformQual: true }, { platform: 'windows' }],
      [{ platform: 'linux' }, { autoDeploymentPlatform: 'linux' }],
      [
        { excludedIds: [1], ids: [2], includePlatformQual: true, platform: 'linux' },
        { excludedIds: [1], ids: [2], platform: 'windows', autoDeploymentPlatform: 'linux' },
      ],
    ])('props %j produce filters %j', async (props, filters) => {
      const w = await mountList(props)
      await fetchOf(w)(5, 10)
      expect(mocks.searchComputer).toHaveBeenCalledWith(filters, { quals: [] }, 5, 10)
    })

    it('uses the custom fetchFn with filters and criteria and still loads lookups', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [{ remoteOfficeId: 1, pollerId: 2 }] })
      const w = await mountList({ fetchFn, ids: [4] })
      await fetchOf(w)(1, 2)
      expect(fetchFn).toHaveBeenCalledWith({ ids: [4] }, { quals: [] }, 1, 2)
      expect(mocks.searchComputer).not.toHaveBeenCalled()
      expect(mocks.getRemoteOffices).toHaveBeenCalled()
      expect(mocks.getPollers).toHaveBeenCalled()
    })

    it('skips lookups when the page is empty', async () => {
      const w = await mountList({})
      await fetchOf(w)(1, 0)
      expect(mocks.getRemoteOffices).not.toHaveBeenCalled()
      expect(mocks.getPollers).not.toHaveBeenCalled()
    })

    it('skips lookups for an empty custom page', async () => {
      const w = await mountList({ fetchFn: vi.fn().mockResolvedValue({ items: [] }) })
      await fetchOf(w)(1, 0)
      expect(mocks.getRemoteOffices).not.toHaveBeenCalled()
    })
  })

  describe('deleting', () => {
    it('resolves to an empty object without a deleteFn', async () => {
      const w = await mountList({})
      await expect(w.findComponent(Container).props('deleteFn')({ id: 1 })).resolves.toEqual({})
    })

    it('delegates to the supplied deleteFn', async () => {
      const deleteFn = vi.fn().mockResolvedValue('done')
      const w = await mountList({ deleteFn })
      await expect(w.findComponent(Container).props('deleteFn')({ id: 1 })).resolves.toBe('done')
      expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
    })
  })

  describe('columns', () => {
    const keys = async (props) =>
      (await mountList(props))
        .findComponent(Container)
        .props('columns')
        .map((c) => c.key)

    it('always has the core columns', async () => {
      expect(await keys({})).toEqual(
        expect.arrayContaining([
          'name',
          'hostName',
          'ipAddress',
          'pollerId',
          'osName',
          'agentVersion',
        ])
      )
    })

    it.each([
      ['servicePack'],
      ['architecture'],
      ['loggedOnUser'],
      ['patchEnabled'],
      ['healthType'],
      ['rebootRequired'],
      ['remoteOfficeId'],
    ])('hiddenColumns removes %s', async (col) => {
      expect(await keys({})).toContain(col)
      expect(await keys({ hiddenColumns: [col] })).not.toContain(col)
    })

    it.each([
      [{ showAgentId: true }, 'agentName', true],
      [{}, 'agentName', false],
      [{ hasActions: true }, 'actions', true],
      [{}, 'actions', false],
    ])('%j -> %s present: %s', async (props, col, present) => {
      expect((await keys(props)).includes(col)).toBe(present)
    })
  })

  describe('search', () => {
    it('hides search unless searchable', async () => {
      expect((await mountList({})).find('.search').exists()).toBe(false)
    })

    it('uses the agent module and default excluded params', async () => {
      const w = await mountList({ searchable: true })
      const bar = w.findComponent(stubs.FlotoSearchBar)
      expect(bar.props('moduleName')).toBe(Constants.AGENT)
      expect(bar.props('excludeSearchParams')).toEqual(['defaultExcluded'])
      expect(bar.props('additionSearchParams')).toEqual([])
    })

    it('adds the agent id search param with showAgentId', async () => {
      const w = await mountList({ searchable: true, showAgentId: true })
      expect(w.findComponent(stubs.FlotoSearchBar).props('additionSearchParams')).toEqual([
        { paramName: 'agentName' },
      ])
    })

    it.each([
      [Constants.ASSET_CONFIGURATION, ['x', 'healthType']],
      [
        Constants.PACKAGES_REMOTE_DEPLOYMENT,
        ['x', 'healthType', 'os_platform', 'lastRefreshCallTime'],
      ],
      [Constants.PATCH_COMPUTERS, ['x']],
    ])('module %s extends custom exclusions to %j', async (moduleName, expected) => {
      const w = await mountList({ searchable: true, moduleName, excludeSearchParams: ['x'] })
      expect(w.findComponent(stubs.FlotoSearchBar).props('excludeSearchParams')).toEqual(expected)
    })

    it('applies search criteria and refreshes the list', async () => {
      const w = await mountList({ searchable: true })
      const criteria = { quals: [{ q: 1 }] }
      w.findComponent(stubs.FlotoSearchBar).vm.$emit('change', criteria)
      expect(refreshList).toHaveBeenCalled()
      await w.findComponent(Container).props('fetchFn')(1, 0)
      expect(mocks.searchComputer).toHaveBeenCalledWith({}, criteria, 1, 0)
    })
  })

  describe('actions and slots', () => {
    it.each([
      [undefined, 'computer'],
      ['asset', 'asset'],
      ['', 'computer'],
    ])('delete label for itemLabel=%s is tc(%s)', async (itemLabel, label) => {
      const w = await mountList(itemLabel === undefined ? {} : { itemLabel }, { id: 1 })
      expect(w.find('.del').attributes('data-msg')).toBe(`confirm_delete_item:${label}`)
    })

    it('removes the row when deletion is confirmed', async () => {
      const w = await mountList({}, { id: 1 })
      w.findComponent(stubs.FlotoDeleteBtn).vm.$emit('confirm')
      expect(remove).toHaveBeenCalled()
    })

    it('lets the parent replace the delete button and stick the row', async () => {
      let api
      const w = await mountList(
        { hoverableActions: true },
        { id: 8 },
        { action: (p) => ((api = p), h('i', { class: 'mine' })) }
      )
      expect(w.find('.del').exists()).toBe(false)
      expect(w.find('.slot-actions .mine').exists()).toBe(true)
      expect(w.find('.slot-actions td').classes('hover-action-container')).toBe(true)
      api.stickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(true)
      api.unstickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(false)
    })

    it.each([
      [true, true],
      [false, false],
    ])('allowBulkAction=%s renders bulk slot=%s', async (allowBulkAction, rendered) => {
      const w = await mountList(
        { allowBulkAction },
        {},
        { 'bulk-actions': (p) => h('b', { class: 'b' }, String(p.selected)) }
      )
      expect(w.find('.bulk .b').exists()).toBe(rendered)
    })

    it('forwards selection-change, default slot and refresh', async () => {
      const w = await mountList({}, {}, { default: (p) => h('i', { class: 'd' }, p.marker) })
      expect(w.find('.d').text()).toBe('m')
      w.findComponent(Container).vm.$emit('selection-change', [1])
      expect(w.emitted('selection-change')[0]).toEqual([[1]])
      w.vm.refresh()
      expect(Container.refresh).toHaveBeenCalled()
    })
  })
})
