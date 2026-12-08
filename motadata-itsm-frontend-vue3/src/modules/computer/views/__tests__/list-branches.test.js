import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const h = vi.hoisted(() => ({
  route: { params: {} },
  push: vi.fn(),
  getModuleRoute: vi.fn(),
  pageComputed: {},
  pageMethods: {},
  isArchived: vi.fn(),
  updatePref: vi.fn(),
  searchComputer: vi.fn(),
  getAgentSetting: vi.fn(),
  getPollers: vi.fn(),
  getOffices: vi.fn(),
  exportData: vi.fn(),
  getExportCols: vi.fn(),
  downloadApi: vi.fn(),
  getCols: vi.fn(),
  items: { value: [] },
  modules: { value: [] },
  attachmentPassword: { value: 'pw' },
  bus: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
    VULN_ENDPOINT_SCOPE: 'endpoint_scope',
    COMPUTER: 'computer',
    AGENT: 'agent',
    PATCH: 'patch',
    ENDPOINT_VIEW: 'endpoint_view',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k, n) => `tc:${k}${n ? `:${n}` : ''}`,
    __t: (k) => `__${k}`,
  }),
}))
vi.mock('vue-router', () => ({ useRoute: () => h.route, useRouter: () => ({ push: h.push }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: h.modules }),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => h.pageComputed,
  usePageMethods: () => h.pageMethods,
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: ref(() => ['hostName', 'ghost']),
    defaultLayout: ref(() => 'list'),
    preferences: ref({}),
    attachmentPassword: h.attachmentPassword,
  }),
  usePreferenceMethods: () => ({ updateModulePreference: h.updatePref }),
}))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerApi: (...a) => h.searchComputer(...a),
}))
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: (...a) => h.getAgentSetting(...a),
  getDiscoverPollerConfigApi: (...a) => h.getPollers(...a),
}))
vi.mock('@modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: (...a) => h.getOffices(...a),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: (...a) => h.exportData(...a),
  getExportAvailableColumnsApi: (...a) => h.getExportCols(...a),
}))
vi.mock('@modules/reports/reports-api', () => ({ downloadApi: (...a) => h.downloadApi(...a) }))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...a) => {
    h.getCols(...a)
    return [
      { key: 'hostName', name: 'Host', sortable: true },
      { key: 'ipAddress', name: 'IP' },
    ]
  },
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (m, c) => ({ m, c }),
  isArchivedQualExist: (...a) => h.isArchived(...a),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc_${v}` }))
vi.mock('@/utils/emitter', () => ({ default: h.bus }))

import ListPage from '../list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['restoreThroughRefresh', 'immediate', 'moduleName'],
  emits: ['select-item', 'items-received', 'pageChange'],
  setup: () => ({
    h,
    refresh: (...a) => window.__r(...a),
    backgroundRefresh: (...a) => window.__bg(...a),
  }),
  expose: ['backgroundRefresh'],
  template:
    '<div><slot name="add-controls" :refreshList="refresh" :items="h.items.value" sortedColumn="sk" />' +
    '<slot name="before-list" /><slot name="bulk-actions" :selectedItemIds="[1]" />' +
    '<slot name="list-items" :items="h.items.value" :update="() => {}" :activateItem="() => {}" /></div>',
}

const mountList = (props = {}) =>
  shallowMount(ListPage, {
    props,
    global: {
      stubs: {
        AutoRefreshProvider: {
          name: 'AutoRefreshProvider',
          emits: ['timer-count-change'],
          template: '<div><slot /></div>',
        },
        FlotoCrudContainer: crudStub,
        FlotoPageHeader: {
          template: '<div><slot name="title-append" /><slot name="after-title" /></div>',
        },
        FlotoSearchSelector: { name: 'FlotoSearchSelector', emits: ['change'], template: '<i />' },
        CallTimer: { name: 'CallTimer', props: ['startTime'], template: '<i />' },
        ExportDrawer: {
          name: 'ExportDrawer',
          props: ['moduleName', 'createFn', 'supportedDataFn'],
          template: '<i />',
        },
        ExportButton: { name: 'ExportButton', props: ['downloadFn'], template: '<i />' },
        ColumnSelector: {
          name: 'ColumnSelector',
          props: ['modelValue', 'columnOrder'],
          emits: ['change'],
          template: '<i />',
        },
        ListPageActionMenu: {
          name: 'ListPageActionMenu',
          props: ['items'],
          emits: ['refresh'],
          template: '<i />',
        },
        BulkActions: {
          name: 'BulkActions',
          props: ['moduleName'],
          emits: ['bulk-action-error'],
          template: '<i />',
        },
        BulkUpdateErrorDrawer: {
          name: 'BulkUpdateErrorDrawer',
          props: ['errors'],
          template: '<i />',
        },
        ListTable: { name: 'ListTable', props: ['selectable'], template: '<i />' },
        FlotoSearchBar: true,
        MAlert: { template: '<div class="alert"><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MIcon: true,
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })

const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
const MOD = 'patch_computers'

beforeEach(() => {
  vi.clearAllMocks()
  window.__r = vi.fn()
  window.__bg = vi.fn()
  h.route.params = { configType: MOD }
  h.items.value = [{ id: 1 }]
  h.modules.value = ['asset', 'cmdb']
  h.attachmentPassword.value = 'pw'
  h.isArchived.mockReturnValue(false)
  h.pageComputed = {
    [`${MOD}SelectedSearch`]: () => ({ qualifications: [{ q: 1 }] }),
    [`${MOD}SearchCriterias`]: () => [{ c: 1 }],
    [`${MOD}PageData`]: () => ({ current: 2 }),
  }
  h.pageMethods = {
    [`${MOD}SetListIds`]: vi.fn(),
    [`${MOD}SetPageData`]: vi.fn(),
    [`${MOD}SelectSearch`]: vi.fn(),
  }
  h.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  h.searchComputer.mockResolvedValue({ items: [] })
  h.getAgentSetting.mockResolvedValue({ optForMoreSecureCommunication: false })
  h.getOffices.mockResolvedValue({ items: [{ id: 1 }] })
  h.getPollers.mockResolvedValue({ items: [{ id: 2 }] })
  h.updatePref.mockResolvedValue()
})

describe('computer list license-based columns', () => {
  it.each([
    [['asset', 'cmdb'], []],
    [['cmdb'], ['assetId']],
    [['asset'], ['ciId']],
    [[], ['assetId', 'ciId']],
  ])('licensed modules %j disallows %j', (modules, disallowed) => {
    h.modules.value = modules
    mountList()
    expect(h.getCols).toHaveBeenCalledWith(MOD, disallowed)
  })

  it('column selector shows available columns only and persists changes', async () => {
    const w = mountList()
    const sel = w.findComponent({ name: 'ColumnSelector' })
    expect(sel.props('modelValue').map((c) => c.key)).toEqual(['hostName'])
    sel.vm.$emit('change', [{ key: 'ipAddress' }])
    await flushPromises()
    expect(h.updatePref).toHaveBeenCalledWith({ moduleName: MOD, columns: ['ipAddress'] })
    expect(window.__r).toHaveBeenCalled()
  })

  it('keeps resolving columns after agent settings load with secure communication on', async () => {
    h.getAgentSetting.mockResolvedValue({ optForMoreSecureCommunication: true })
    const w = mountList()
    await flushPromises()
    expect(h.getAgentSetting).toHaveBeenCalled()
    expect(
      w
        .findComponent({ name: 'ColumnSelector' })
        .props('modelValue')
        .map((c) => c.key)
    ).toEqual(['hostName'])
  })
})

describe('computer list header', () => {
  it.each([
    [[{ id: 1 }], false, true],
    [[{ id: 1 }], true, false],
    [[], false, false],
  ])('items=%j archived=%s -> export visible=%s', (items, archived, visible) => {
    h.items.value = items
    h.isArchived.mockReturnValue(archived)
    const w = mountList()
    expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(visible)
    expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(visible)
  })

  it.each([
    [{}, true],
    [{ searchTitle: 'Saved' }, false],
  ])('props %j -> selector=%s', (props, selector) => {
    const w = mountList(props)
    expect(w.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(selector)
    expect(w.text().includes('Saved')).toBe(!selector)
    expect(crud(w).props('restoreThroughRefresh')).toBe(selector)
  })

  it('dashboard module name overrides route and hides the search bar', () => {
    const w = mountList({ dashboardModuleName: 'agent_dash' })
    expect(crud(w).props('moduleName')).toBe('agent_dash')
    expect(crud(w).props('immediate')).toBe(true)
  })

  it('timer shows only with a count; menu refresh refreshes', async () => {
    const w = mountList()
    expect(w.findComponent({ name: 'CallTimer' }).exists()).toBe(false)
    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 15)
    await flushPromises()
    expect(w.findComponent({ name: 'CallTimer' }).props('startTime')).toBe(15)
    w.findComponent({ name: 'ListPageActionMenu' }).vm.$emit('refresh')
    expect(window.__r).toHaveBeenCalled()
  })

  it.each([[true], [false]])('selectable=%s forwarded to table', (selectable) => {
    expect(mountList({ selectable }).findComponent({ name: 'ListTable' }).props('selectable')).toBe(
      selectable
    )
  })

  it('search selector change refreshes', () => {
    mountList().findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', {})
    expect(window.__r).toHaveBeenCalledTimes(1)
  })
})

describe('computer list bulk update errors', () => {
  it('shows alert with pluralised count; hides on page change', async () => {
    const w = mountList()
    expect(w.find('.alert').exists()).toBe(false)
    w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-action-error', [{ id: 1 }, { id: 2 }])
    await flushPromises()
    expect(w.find('.alert').text()).toContain('bulk_update_error')
    expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toHaveLength(2)
    crud(w).vm.$emit('pageChange')
    await flushPromises()
    expect(w.find('.alert').exists()).toBe(false)
  })

  it('empty error array keeps alert hidden', async () => {
    const w = mountList()
    w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-action-error', [])
    await flushPromises()
    expect(w.find('.alert').exists()).toBe(false)
  })

  it('bulk actions operate on the computer module', () => {
    expect(mountList().findComponent({ name: 'BulkActions' }).props('moduleName')).toBe('computer')
  })
})

describe('computer list fetch', () => {
  it.each([
    [undefined, { m: 'agent', c: [{ c: 1 }] }],
    [{ fixed: 1 }, { fixed: 1 }],
  ])('defaultQualifications=%j', async (dq, expected) => {
    const w = mountList({ defaultQualifications: dq })
    await w.vm.$.setupState.fetchData(10, 20, 'sk')
    expect(h.searchComputer).toHaveBeenCalledWith({}, expected, 10, 20, 'sk')
    expect(h.pageMethods[`${MOD}SetPageData`]).toHaveBeenCalledWith({ current: 3 })
  })

  it('loads remote offices and pollers for returned items and exposes them to rows', async () => {
    h.searchComputer.mockResolvedValue({ items: [{ remoteOfficeId: 1, pollerId: 2 }] })
    const w = mountList()
    await w.vm.$.setupState.fetchData(10, 0)
    await flushPromises()
    expect(h.getOffices).toHaveBeenCalledWith({ ids: [1] }, undefined, undefined, {
      archived: true,
    })
    expect(h.getPollers).toHaveBeenCalledWith({ ids: [2] })
    expect(w.vm.$.setupState.remoteOfficeList).toEqual([{ id: 1 }])
    expect(w.vm.$.setupState.pollerList).toEqual([{ id: 2 }])
  })

  it('skips lookups for an empty result', async () => {
    const w = mountList()
    await w.vm.$.setupState.fetchData(10, 0)
    expect(h.getOffices).not.toHaveBeenCalled()
    expect(h.getPollers).not.toHaveBeenCalled()
  })

  it('works without page store entries', async () => {
    h.pageComputed = {}
    h.pageMethods = {}
    const w = mountList()
    await w.vm.$.setupState.fetchData(10, 0)
    expect(h.searchComputer).toHaveBeenCalledWith({}, { m: 'agent', c: [] }, 10, 0, undefined)
    expect(crud(w).props('moduleName')).toBe(MOD)
  })

  it('select-item opens the agent view; items-received stores ids', () => {
    const w = mountList()
    crud(w).vm.$emit('select-item', { id: 6 })
    expect(h.push).toHaveBeenCalledWith({
      m: 'agent',
      r: 'view',
      o: { params: { id: 6, configType: MOD } },
    })
    crud(w).vm.$emit('items-received', [{ id: 8 }])
    expect(h.pageMethods[`${MOD}SetListIds`]).toHaveBeenCalledWith([8])
    delete h.pageMethods[`${MOD}SetListIds`]
    expect(() => crud(mountList()).vm.$emit('items-received', [{ id: 8 }])).not.toThrow()
  })
})

describe('computer list export per module', () => {
  it.each([
    ['patch_computers', 'endpoint_view', 'endpoint_view'],
    ['packages_computers', 'endpoint_view', 'endpoint_view'],
    ['endpoint_scope', 'endpoint_view', 'endpoint_view'],
    ['computer', 'patch', 'computer'],
  ])('module %s exports model=%s, supported patchType=%s', async (mod, model, patchType) => {
    h.route.params = { configType: mod }
    const w = mountList()
    const drawer = w.findComponent({ name: 'ExportDrawer' })
    await drawer.props('createFn')({ exportFormat: 'csv', columns: ['a'], enabled: true })
    const [req, msg] = h.exportData.mock.calls[0]
    expect(req).toMatchObject({
      model,
      reportDetailRest: { type: 'PatchReportDetailRest', patchType: model },
      attachmentPassword: 'enc_pw',
      columns: [{ propKey: 'a', orderNumber: 1 }],
    })
    expect(msg).toBe('__endpoint_export_successfully')
    drawer.props('supportedDataFn')()
    expect(h.getExportCols).toHaveBeenCalledWith('patch', { patchType })
  })

  it.each([
    [{ enabled: true, protectedPassword: 'own' }, 'enc_own'],
    [{ enabled: true }, 'enc_pw'],
    [{ enabled: false }, ''],
  ])('export password for %j', async (data, pw) => {
    const w = mountList()
    await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({ columns: [], ...data })
    expect(h.exportData.mock.calls[0][0].attachmentPassword).toBe(pw)
  })

  it.each([
    ['endpoint_scope', 'endpoint_view'],
    ['patch_computers', 'endpoint_view'],
    ['computer', 'computer'],
  ])('download for %s sends model %s', async (mod, model) => {
    h.route.params = { configType: mod }
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({ exportFormat: 'excel' })
    const [name, req, sorted] = h.downloadApi.mock.calls[0]
    expect(name).toBe(mod)
    expect(req).toMatchObject({
      model,
      qualification: { fixed: 1 },
      columns: [{ propKey: 'hostName', orderNumber: 1 }],
    })
    expect(req.reportDetailRest).toEqual(
      model === 'endpoint_view'
        ? { type: 'PatchReportDetailRest', patchType: 'endpoint_view' }
        : undefined
    )
    expect(sorted).toBe('sk')
  })

  it('export honours defaultQualifications', async () => {
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({ columns: [] })
    expect(h.exportData.mock.calls[0][0].qualification).toEqual({ fixed: 1 })
  })
})

describe('computer list lifecycle', () => {
  const searches = [{ systemName: 'Online' }, { systemName: 'Offline' }]

  it('selects the saved search matching the route qualification', () => {
    h.route.params = { configType: MOD, qualification: 'OFFLINE' }
    h.pageComputed[`${MOD}Searches`] = () => searches
    mountList()
    expect(h.pageMethods[`${MOD}SelectSearch`]).toHaveBeenCalledWith(searches[1])
  })

  it.each([
    ['no match', { qualification: 'zzz' }, () => searches],
    ['no getter', { qualification: 'online' }, undefined],
    ['null searches', { qualification: 'online' }, () => null],
    ['no param', {}, () => searches],
  ])('does not select with %s', (_n, params, getter) => {
    h.route.params = { configType: MOD, ...params }
    if (getter) h.pageComputed[`${MOD}Searches`] = getter
    mountList()
    expect(h.pageMethods[`${MOD}SelectSearch`]).not.toHaveBeenCalled()
  })

  it('subscribes to the list refresh bus event and background-refreshes', async () => {
    mountList()
    await flushPromises()
    const [evt, handler] = h.bus.on.mock.calls[0]
    expect(evt).toBe(`app:${MOD}:list:refresh`)
    handler()
    expect(window.__bg).toHaveBeenCalledTimes(1)
  })
})
