import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@components/search/sources', () => ({
  computerExcludeSearchParams: ['someParam', 'lastRefreshCallTime'],
  endpointAgentIdSearchParams: () => [{ paramName: 'agentName' }],
  endpointGroupSearchParams: () => [{ paramName: 'computer_group' }],
}))

vi.mock('@/filters/datetime.js', () => ({
  default: (value) => (value ? `DT:${value}` : ''),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@components/data-picker/architecture-picker.vue', () => ({
  default: { name: 'ArchitecturePicker', template: '<div />' },
}))

vi.mock('@components/data-picker/system-health-picker.vue', () => ({
  default: { name: 'SystemHealthPicker', template: '<div />' },
}))

const mockSearchComputerApi = vi.fn().mockResolvedValue({
  items: [{ id: 1, remoteOfficeId: 10, pollerId: 20 }],
  total: 1,
})

vi.mock('@modules/computer/computer-api', () => ({
  searchComputerApi: (...args) => mockSearchComputerApi(...args),
}))

vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [{ id: 10, name: 'Office1' }] }),
}))

const mockResolveComputerGroups = vi.fn().mockResolvedValue([
  { id: 1, name: 'Finance' },
  { id: 2, name: 'Servers' },
])
vi.mock('@/state/computer-group/helpers', () => ({
  useComputerGroupMethods: () => ({
    resolveComputerGroups: (...args) => mockResolveComputerGroups(...args),
  }),
}))

vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn().mockResolvedValue({ optForMoreSecureCommunication: false }),
  getDiscoverPollerConfigApi: vi.fn().mockResolvedValue({ items: [{ id: 20, name: 'Poller1' }] }),
}))

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    AGENT: 'agent',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))

import ComputerList from '../computer-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(ComputerList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        FlotoContentLoader: {
          name: 'FlotoContentLoader',
          props: ['loading'],
          template: '<div><slot /></div>',
        },
        FlotoDot: { template: '<span />' },
        FlotoDeleteBtn: { template: '<span />' },
        FlotoUserDrawer: { template: '<span />' },
        FlotoSearchBar: { template: '<span />' },
        ResourceListTitle: { template: '<div />' },
        ArchitecturePicker: { template: '<div />' },
        SystemHealthPicker: { template: '<div />' },
      },
    },
  })

describe('ComputerList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('disableRoute')).toBe(false)
    expect(wrapper.props('itemLabel')).toBe('computer')
  })

  // Bug 43057: this list renders under an "Endpoints" heading on the remote-office
  // form, where the row delete confirmation used to say "Computer". itemLabel lets
  // the caller pick the noun, mirroring the prop _base-computer-list.vue already has.
  describe('deleteItemLabel', () => {
    it('defaults to the computer noun so existing callers are unaffected', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.deleteItemLabel).toBe('computer')
    })

    it('uses the itemLabel prop when the caller supplies one', () => {
      const wrapper = mountComp({ itemLabel: 'endpoint' })
      expect(wrapper.vm.$.setupState.deleteItemLabel).toBe('endpoint')
    })

    it('falls back to computer when itemLabel is empty', () => {
      const wrapper = mountComp({ itemLabel: '' })
      expect(wrapper.vm.$.setupState.deleteItemLabel).toBe('computer')
    })
  })

  it('tableColumns includes core columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('hostName')
    expect(keys).toContain('ipAddress')
    expect(keys).toContain('pollerId')
    expect(keys).toContain('osName')
  })

  it('tableColumns hides columns based on hiddenColumns prop', () => {
    const wrapper = mountComp({ hiddenColumns: ['servicePack', 'architecture', 'loggedOnUser'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('servicePack')
    expect(keys).not.toContain('architecture')
    expect(keys).not.toContain('loggedOnUser')
  })

  describe('agentName column', () => {
    it('is hidden by default so other endpoint pickers are unaffected', () => {
      const wrapper = mountComp()
      const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('agentName')
    })

    it('is included and labelled Agent ID when showAgentId is set', () => {
      const wrapper = mountComp({ showAgentId: true })
      const col = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'agentName')
      expect(col).toBeDefined()
      expect(col.name).toBe('agent_id')
    })

    it('sits between the endpoint id and host name columns', () => {
      const wrapper = mountComp({ showAgentId: true })
      const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys.indexOf('agentName')).toBe(keys.indexOf('name') + 1)
      expect(keys.indexOf('agentName')).toBe(keys.indexOf('hostName') - 1)
    })

    it('adds the Agent ID search param only when showAgentId is set', () => {
      expect(mountComp().vm.$.setupState.additionSearchParams).toEqual([])
      expect(
        mountComp({ showAgentId: true }).vm.$.setupState.additionSearchParams.map(
          (p) => p.paramName
        )
      ).toEqual(['agentName'])
    })

    it.each([
      ['AGENT-1', 'AGENT-1'],
      ['', '---'],
    ])('renders agentName=%s as "%s"', async (agentName, expected) => {
      const wrapper = mount(ComputerList, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="agentName" :item="item" /></div>',
              data: () => ({ item: { id: 1, agentName } }),
            },
          },
        },
      })
      await flushPromises()
      expect(wrapper.find('td').text()).toBe(expected)
    })
  })

  describe('lastRefreshCallTime (Last Sync Date) column', () => {
    it('is hidden by default so other endpoint pickers are unaffected', () => {
      const keys = mountComp().vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('lastRefreshCallTime')
    })

    it('is included, labelled Last Sync Date and placed after version when showLastSyncDate is set', () => {
      const columns = mountComp({ showLastSyncDate: true }).vm.$.setupState.tableColumns
      const keys = columns.map((c) => c.key)
      expect(columns.find((c) => c.key === 'lastRefreshCallTime').name).toBe('last_sync_date')
      expect(keys.indexOf('lastRefreshCallTime')).toBe(keys.indexOf('agentVersion') + 1)
    })

    it('un-hides the Last Sync Date filter from the default list only when showLastSyncDate is set', () => {
      const exclusions = (props) => mountComp(props).vm.$.setupState.handleExcludeSearchParams
      expect(exclusions()).toEqual(['someParam', 'lastRefreshCallTime'])
      expect(exclusions({ showLastSyncDate: true })).toEqual(['someParam'])
    })

    it('keeps an explicit lastRefreshCallTime exclusion even when showLastSyncDate is set', () => {
      const excludeSearchParams = ['lastRefreshCallTime', 'os_platform']
      expect(
        mountComp({ excludeSearchParams, showLastSyncDate: true }).vm.$.setupState
          .handleExcludeSearchParams
      ).toEqual(excludeSearchParams)
    })

    it('keeps the remote-deployment exclusion of lastRefreshCallTime when showLastSyncDate is set', () => {
      expect(
        mountComp({
          excludeSearchParams: ['x'],
          moduleName: 'packages_remote_deployment',
          showLastSyncDate: true,
        }).vm.$.setupState.handleExcludeSearchParams
      ).toContain('lastRefreshCallTime')
    })

    it.each([
      [1704067200000, 'DT:1704067200000'],
      [undefined, '---'],
    ])('renders lastRefreshCallTime=%s as "%s"', async (lastRefreshCallTime, expected) => {
      const wrapper = mount(ComputerList, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="lastRefreshCallTime" :item="item" /></div>',
              data: () => ({ item: { id: 1, lastRefreshCallTime } }),
            },
          },
        },
      })
      await flushPromises()
      expect(wrapper.find('td').text()).toBe(expected)
    })
  })

  // Improvement 47562
  describe('endpointGroup (Endpoint Group) column', () => {
    it('is hidden by default so other endpoint pickers are unaffected', () => {
      const state = mountComp().vm.$.setupState
      expect(state.tableColumns.map((c) => c.key)).not.toContain('endpointGroup')
      expect(state.additionSearchParams).toEqual([])
    })

    it('adds the column after Last Sync Date and the filter when showEndpointGroup is set', () => {
      const state = mountComp({
        showLastSyncDate: true,
        showEndpointGroup: true,
        showAgentId: true,
      }).vm.$.setupState
      const keys = state.tableColumns.map((c) => c.key)
      expect(keys.indexOf('endpointGroup')).toBe(keys.indexOf('lastRefreshCallTime') + 1)
      expect(state.additionSearchParams.map((p) => p.paramName)).toEqual([
        'agentName',
        'computer_group',
      ])
    })

    const mountGroupCell = async (ids) => {
      const wrapper = mount(ComputerList, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="endpointGroup" :item="item" /></div>',
              data: () => ({ item: { id: 7, computerGroupIds: ids } }),
            },
          },
        },
      })
      await wrapper.vm.$.setupState.loadComputerGroupNames([{ computerGroupIds: [1, 2] }])
      await flushPromises()
      return wrapper
    }

    it('passes each group name separately to the pills', async () => {
      const wrapper = await mountGroupCell([1, 2])
      const pills = wrapper.findComponent({ name: 'SelectedItemPills' })
      expect(pills.props('value')).toEqual(['Finance', 'Servers'])
      expect(pills.props('maxItems')).toBe(1)
      expect(pills.props('variant')).toBe('neutral-lighter')
    })

    it.each([[[]], [undefined]])('shows --- when group ids are %o', async (ids) => {
      const wrapper = await mountGroupCell(ids)
      expect(wrapper.find('td').text()).toBe('---')
    })

    it.each([
      [true, [[1, 2]]],
      [false, undefined],
    ])('with showEndpointGroup=%s resolves group ids as %o', async (show, expected) => {
      mockResolveComputerGroups.mockClear()
      const fetchFn = vi.fn().mockResolvedValue({
        items: [
          { id: 1, computerGroupIds: [1, 2] },
          { id: 2, computerGroupIds: [2] },
        ],
        total: 2,
      })
      await mountComp({ fetchFn, showEndpointGroup: show }).vm.$.setupState.fetchTicketFn(10, 0)
      expect(mockResolveComputerGroups.mock.calls[0]).toEqual(expected)
    })

    it('sends the group filter to the server untouched', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 })
      const groupQual = { leftOperand: { value: 'computer_group' } }
      const state = mountComp({ fetchFn, showEndpointGroup: true }).vm.$.setupState
      state.searchCriterias.quals = [groupQual]
      await state.fetchTicketFn(10, 0)
      expect(fetchFn.mock.calls[0][1].quals).toEqual([groupQual])
    })
  })

  describe('rebootRequired column', () => {
    it('is included by default', () => {
      const wrapper = mountComp()
      const col = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'rebootRequired')
      expect(col).toBeDefined()
      expect(col.name).toBe('reboot_required')
    })

    it('can be hidden via hiddenColumns', () => {
      const wrapper = mountComp({ hiddenColumns: ['rebootRequired'] })
      const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('rebootRequired')
    })

    it.each([
      [true, 'yes'],
      [false, 'no'],
    ])('renders rebootRequired=%s as "%s"', async (rebootRequired, expected) => {
      const wrapper = mount(ComputerList, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="rebootRequired" :item="item" /></div>',
              data: () => ({ item: { id: 1, rebootRequired } }),
            },
          },
        },
      })
      await flushPromises()
      expect(wrapper.find('td').text()).toBe(expected)
    })
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('handleExcludeSearchParams returns default when excludeSearchParams empty', () => {
    const wrapper = mountComp({ excludeSearchParams: [] })
    const state = wrapper.vm.$.setupState
    expect(state.handleExcludeSearchParams).toEqual(['someParam', 'lastRefreshCallTime'])
  })

  it('handleExcludeSearchParams returns custom when excludeSearchParams provided', () => {
    const wrapper = mountComp({ excludeSearchParams: ['customParam'] })
    const state = wrapper.vm.$.setupState
    expect(state.handleExcludeSearchParams).toContain('customParam')
  })

  it('deleteComputerFn calls custom deleteFn when provided', async () => {
    const customDelete = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn: customDelete })
    const state = wrapper.vm.$.setupState
    await state.deleteComputerFn({ id: 1 })
    expect(customDelete).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteComputerFn resolves empty when no deleteFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = await state.deleteComputerFn({ id: 1 })
    expect(result).toEqual({})
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 7 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(7)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [7, 8]
    state.unStickActionFor({ id: 7 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(7)
    expect(state.actionSticked).toContain(8)
  })

  it('getPollerName returns name when poller found', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.pollerList = [{ id: 20, name: 'Poller1' }]
    expect(state.getPollerName(20)).toBe('Poller1')
  })

  it('getPollerName returns --- when poller not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.pollerList = []
    expect(state.getPollerName(999)).toBe('---')
  })

  it('getRemoteOfficeName returns name when found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.remoteOfficeList = [{ id: 10, name: 'Office1' }]
    expect(state.getRemoteOfficeName(10)).toBe('Office1')
  })

  it('getRemoteOfficeName returns undefined when not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.remoteOfficeList = []
    expect(state.getRemoteOfficeName(999)).toBeUndefined()
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ f: 'x' }] }, refreshList)
    expect(state.searchCriterias).toEqual({ quals: [{ f: 'x' }] })
    expect(refreshList).toHaveBeenCalled()
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })

  it('refresh delegates to list ref refresh when available', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refresh = vi.fn()
    state.list = { refresh }
    wrapper.vm.$.exposed.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh is safe when list ref is null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.list = null
    expect(() => wrapper.vm.$.exposed.refresh()).not.toThrow()
  })

  // ── fetchTicketFn delegates to provided fetchFn ──
  it('fetchTicketFn delegates to fetchFn prop when provided', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue({ items: [{ id: 1, remoteOfficeId: 10, pollerId: 20 }] })
    const wrapper = mountComp({ fetchFn, ids: [1], excludedIds: [2] })
    const state = wrapper.vm.$.setupState
    const data = await state.fetchTicketFn(10, 0)
    expect(fetchFn).toHaveBeenCalled()
    expect(data.items.length).toBeGreaterThan(0)
  })

  it('fetchTicketFn calls searchComputerApi when no fetchFn prop', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const data = await state.fetchTicketFn(10, 0)
    expect(mockSearchComputerApi).toHaveBeenCalled()
    expect(data.items.length).toBeGreaterThan(0)
  })

  it('fetchTicketFn adds platform filter when includePlatformQual is true', async () => {
    const wrapper = mountComp({ includePlatformQual: true })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchComputerApi).toHaveBeenCalledWith(
      expect.objectContaining({ platform: 'windows' }),
      expect.anything(),
      10,
      0
    )
  })

  it('fetchTicketFn adds autoDeploymentPlatform when platform prop set', async () => {
    const wrapper = mountComp({ platform: 'linux' })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchComputerApi).toHaveBeenCalledWith(
      expect.objectContaining({ autoDeploymentPlatform: 'linux' }),
      expect.anything(),
      10,
      0
    )
  })

  // ── handleExcludeSearchParams ──
  it('handleExcludeSearchParams expands for ASSET_CONFIGURATION moduleName', () => {
    const wrapper = mountComp({
      excludeSearchParams: ['x'],
      moduleName: 'asset_configuration',
    })
    const state = wrapper.vm.$.setupState
    expect(state.handleExcludeSearchParams).toContain('healthType')
    expect(state.handleExcludeSearchParams).toContain('x')
  })

  it('handleExcludeSearchParams default branch returns local list', () => {
    const wrapper = mountComp({ excludeSearchParams: [], moduleName: 'random_module' })
    const state = wrapper.vm.$.setupState
    expect(state.handleExcludeSearchParams).toEqual(['someParam', 'lastRefreshCallTime'])
  })

  // ── deleteComputerFn ──
  it('deleteComputerFn returns rejected when custom deleteFn rejects', async () => {
    const customDelete = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = mountComp({ deleteFn: customDelete })
    const state = wrapper.vm.$.setupState
    await expect(state.deleteComputerFn({ id: 1 })).rejects.toThrow('fail')
  })

  describe('import filter', () => {
    const qualification = { type: 'RelationalQualificationRest', operator: 'in_case_insensitive' }

    it('hides the Import control unless the screen opts in', async () => {
      const wrapper = mountComp({ searchable: true })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ImportFilter' }).exists()).toBe(false)
    })

    it('shows the Import control when opted in', async () => {
      const wrapper = mountComp({ searchable: true, importFilterType: 'endpoint' })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ImportFilter' }).props('type')).toBe('endpoint')
    })

    it('passes the imported condition to fetchFn with the search bar criteria', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [] })
      const wrapper = mountComp({ fetchFn })
      await flushPromises()
      const state = wrapper.vm.$.setupState
      const refreshList = vi.fn()
      state.applyCriteria({ quals: [{ id: 'search' }] }, vi.fn())
      state.applyImportFilter({ qualifications: [qualification] }, refreshList)

      await state.fetchTicketFn(25, 0)

      expect(refreshList).toHaveBeenCalledOnce()
      expect(fetchFn.mock.calls[0][1].quals).toEqual([{ id: 'search' }, qualification])
    })

    it('leaves the criteria untouched when nothing is imported', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [] })
      const wrapper = mountComp({ fetchFn })
      await flushPromises()

      await wrapper.vm.$.setupState.fetchTicketFn(25, 0)

      expect(fetchFn.mock.calls[0][1]).toEqual({ quals: [] })
    })
  })
})
