import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getDiscoveryAgentsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, remoteOfficeId: 100, pollerId: 200 },
        { id: 2, remoteOfficeId: null, pollerId: null },
      ],
      total: 2,
    })
  ),
  getDiscoverPollerConfigApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 200, name: 'PollerA' }] })
  ),
  getAgentSettingApi: vi.fn(() => Promise.resolve({})),
  deleteComputerApi: vi.fn(() => Promise.resolve()),
  resolveComputerGroups: vi.fn(() =>
    Promise.resolve([
      { id: 1, name: 'Finance' },
      { id: 2, name: 'Servers' },
    ])
  ),
  buildRelationalQualificationStructure: vi.fn(() => ({ q: 1 })),
  getRemoteOfficesApi: vi.fn(() => Promise.resolve({ items: [{ id: 100, name: 'OfficeA' }] })),
  fetchLicense: vi.fn(() => Promise.resolve({})),
  getModuleRoute: vi.fn((moduleName, routeName, args) => ({
    name: `admin.${moduleName}.${routeName}`,
    ...args,
  })),
}))

// Echo interpolated params so the delete wording is observable — a bare
// (k) => k mock renders 'computer' and 'endpoint' identically.
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k, named) =>
      named && typeof named === 'object' ? `${k}:${Object.values(named).join(',')}` : k,
    tc: (k) => k,
  })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: apiMocks.getModuleRoute })),
}))
vi.mock('@/constants', () => ({ default: { AGENT: 'agent' } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    license: ref({ endpointScopeCount: 10, assignedEndpointScopeCount: 5, usedEndpointScope: 3 }),
  })),
  useLicenseMethods: vi.fn(() => ({ fetchLicense: apiMocks.fetchLicense })),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryAgentsApi: apiMocks.getDiscoveryAgentsApi,
  getDiscoverPollerConfigApi: apiMocks.getDiscoverPollerConfigApi,
  getAgentSettingApi: apiMocks.getAgentSettingApi,
}))
vi.mock('@/modules/patch-management/patch-management-api', () => ({
  deleteComputerApi: apiMocks.deleteComputerApi,
}))
vi.mock('@/state/computer-group/helpers', () => ({
  useComputerGroupMethods: () => ({ resolveComputerGroups: apiMocks.resolveComputerGroups }),
}))
// Partial mock: the real transform chain (@/data/search) needs the other exports,
// and the payload shape is what TFS-46196 is about.
vi.mock('@/data/qualification', async (importOriginal) => ({
  ...(await importOriginal()),
  buildRelationalQualificationStructure: apiMocks.buildRelationalQualificationStructure,
}))
vi.mock('@/components/item-creation-forms/add-computer-drawer.vue', () => ({
  default: {
    template: '<div />',
    name: 'AddComputerDrawer',
    props: {
      hiddenColumns: null,
      showAgentId: { type: Boolean, default: false },
      showLastSyncDate: { type: Boolean, default: false },
      showEndpointGroup: { type: Boolean, default: false },
      excludedIds: null,
      excludeSearchParams: null,
      moduleName: null,
      hasUpdate: null,
      allowBulkAction: null,
    },
  },
}))
vi.mock('@/components/data-picker/architecture-picker.vue', () => ({
  default: { template: '<div />', name: 'ArchitecturePicker' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    template: '<div><slot name="before-title" /></div>',
    name: 'ResourceListTitle',
    props: { name: String, link: Object, externalLink: Boolean, internalLink: Boolean },
  },
}))
vi.mock('@/filters/datetime.js', () => ({
  default: (value) => (value ? `DT:${value}` : ''),
}))
vi.mock('@/components/search/sources', () => ({
  endpointcomputerExcludeSearchParams: [],
  endpointAgentIdSearchParams: () => [{ paramName: 'agentName' }],
  endpointGroupSearchParams: () => [{ paramName: 'computer_group' }],
}))
vi.mock('@/modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: apiMocks.getRemoteOfficesApi,
}))
vi.mock('../../components/endpoint-scope/bulk-actions.vue', () => ({
  default: { template: '<div />', name: 'BulkActions' },
}))
vi.mock('@/modules/remote-deployment/components/bulk-update-error-drawer.vue', () => ({
  default: { template: '<div />', name: 'BulkUpdateErrorDrawer' },
}))

import EndpointsScope from '../../views/endpoints-scope.vue'

const refreshListSpy = vi.fn()
const containerRefreshSpy = vi.fn()

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  setup(_, { slots, expose }) {
    expose({ refresh: containerRefreshSpy })
    return () => {
      const out = []
      const noop = () => {}
      if (slots['add-controls'])
        out.push(
          slots['add-controls']({
            refreshList: refreshListSpy,
            items: [{ id: 1 }, { id: 2 }],
          })
        )
      if (slots['bulk-actions']) out.push(slots['bulk-actions']({ selectedIds: [] }))
      if (slots.form) out.push(slots.form())
      if (slots.name) out.push(slots.name({ item: { id: 11, active: true, name: 'host-1' } }))
      if (slots.name) out.push(slots.name({ item: { id: 12, active: false, name: 'host-2' } }))
      if (slots.hostName) {
        out.push(slots.hostName({ item: { hostName: 'h1' } }))
        out.push(slots.hostName({ item: { hostName: null } }))
      }
      if (slots.ipAddress) {
        out.push(slots.ipAddress({ item: { ipAddress: '127.0.0.1' } }))
        out.push(slots.ipAddress({ item: { ipAddress: null } }))
      }
      if (slots.pollerId) out.push(slots.pollerId({ item: { pollerId: 200 } }))
      if (slots.osName) out.push(slots.osName({ item: { osName: 'Linux' } }))
      if (slots.agentVersion) out.push(slots.agentVersion({ item: { agentVersion: '2.0' } }))
      if (slots.servicePack) out.push(slots.servicePack({ item: { servicePack: 'sp1' } }))
      if (slots.credentialProfileName)
        out.push(slots.credentialProfileName({ item: { credentialProfileName: 'cp' } }))
      if (slots.architecture) out.push(slots.architecture({ item: { architecture: 'x86' } }))
      if (slots.rebootRequired) {
        out.push(slots.rebootRequired({ item: { rebootRequired: true } }))
        out.push(slots.rebootRequired({ item: { rebootRequired: false } }))
      }
      if (slots.remoteOfficeId) out.push(slots.remoteOfficeId({ item: { remoteOfficeId: 100 } }))
      if (slots.actions) out.push(slots.actions({ item: { id: 1 }, remove: noop }))
      return out
    }
  },
}

const localStubs = {
  FlotoFixedView: { name: 'FlotoFixedView', template: '<div><slot /></div>' },
  FlotoContentLoader: { name: 'FlotoContentLoader', template: '<div><slot /></div>' },
  FlotoCrudContainer: FlotoCrudContainerStub,
  // Declares `message` so the confirmation wording is readable via props();
  // the global stub swallows it into attrs.
  FlotoDeleteBtn: { name: 'FlotoDeleteBtn', props: ['message'], template: '<div><slot /></div>' },
  // Renders the before-title slot so the status FlotoDot is observable; the auto
  // stub swallows named slots.
  ResourceListTitle: {
    name: 'ResourceListTitle',
    props: { name: String, link: Object, externalLink: Boolean, internalLink: Boolean },
    template: '<div class="resource-list-title-stub"><slot name="before-title" />{{ name }}</div>',
  },
}

const factory = () =>
  shallowMount(EndpointsScope, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('EndpointsScope view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('loading starts as true', () => {
    expect(factory().vm.loading).toBe(true)
  })

  // Bug 46251: header must show the license's fixed usedEndpointScope, not a
  // count derived from the (possibly filtered) list fetch.
  it('Total End Points header renders license.usedEndpointScope / capacity', () => {
    const wrapper = factory()
    expect(wrapper.text()).toContain('3/5')
  })

  // Bug 43057: the row remove confirmation must say Endpoint on this screen.
  it('words the row remove confirmation with endpoint, not computer', () => {
    const btn = factory().findComponent({ name: 'FlotoDeleteBtn' })
    expect(btn.exists()).toBe(true)
    expect(btn.props('message')).toBe('confirm_remove_item:endpoint')
  })

  // Improvement 42979: the Endpoint ID must be a link to the endpoint detail
  // page, not plain text.
  describe('Endpoint ID column', () => {
    it('renders each Endpoint ID through ResourceListTitle', () => {
      const titles = factory().findAllComponents({ name: 'ResourceListTitle' })
      expect(titles).toHaveLength(2)
      expect(titles.map((c) => c.props('name'))).toEqual(['host-1', 'host-2'])
    })

    it('links each Endpoint ID to the endpoint scope detail route for that item', () => {
      const titles = factory().findAllComponents({ name: 'ResourceListTitle' })
      expect(titles[0].props('link')).toEqual({
        name: 'admin.asset-management.endpoint-scope-view',
        params: { id: 11 },
      })
      expect(titles[1].props('link')).toEqual({
        name: 'admin.asset-management.endpoint-scope-view',
        params: { id: 12 },
      })
    })

    it('resolves the link through the asset-management module route', () => {
      factory()
      expect(apiMocks.getModuleRoute).toHaveBeenCalledWith(
        'asset-management',
        'endpoint-scope-view',
        { params: { id: 11 } }
      )
    })

    it('keeps the ID navigable in-app and via the external-link affordance', () => {
      const title = factory().findComponent({ name: 'ResourceListTitle' })
      expect(title.props('internalLink')).toBe(true)
      expect(title.props('externalLink')).toBe(true)
    })
  })

  it('Add Computers drawer hides loggedOnUser, patchEnabled and healthType', () => {
    const drawer = factory().findComponent({ name: 'AddComputerDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('hiddenColumns')).toEqual(['loggedOnUser', 'patchEnabled', 'healthType'])
  })

  it('tableColumns is a computed array', () => {
    expect(Array.isArray(factory().vm.tableColumns)).toBe(true)
  })

  // Improvement 44956
  describe('Agent ID column', () => {
    // Renders one agentName cell in isolation so the assertion cannot be
    // satisfied by another column's '---' placeholder.
    const mountAgentIdCell = (item) =>
      shallowMount(EndpointsScope, {
        global: {
          plugins: [createPinia()],
          stubs: {
            ...localStubs,
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { slots }) {
                return () => (slots.agentName ? slots.agentName({ item }) : null)
              },
            },
          },
        },
      })

    it('is declared in tableColumns and labelled Agent ID', () => {
      const col = factory().vm.tableColumns.find((c) => c.key === 'agentName')
      expect(col).toBeDefined()
      expect(col.name).toBe('agent_id')
    })

    it('sits after Endpoint ID and before Host Name', () => {
      const keys = factory().vm.tableColumns.map((c) => c.key)
      expect(keys.indexOf('agentName')).toBe(keys.indexOf('name') + 1)
      expect(keys.indexOf('agentName')).toBe(keys.indexOf('hostName') - 1)
    })

    it('renders the endpoint agent id', () => {
      expect(mountAgentIdCell({ agentName: 'AGENT-6' }).find('td').text()).toBe('AGENT-6')
    })

    it('shows --- when the endpoint has no agent id', () => {
      expect(mountAgentIdCell({ agentName: null }).find('td').text()).toBe('---')
    })

    it('is searchable from the list search bar', () => {
      const params = factory().vm.agentIdSearchParams
      expect(params.map((p) => p.paramName)).toContain('agentName')
    })

    it('is enabled in the Add Endpoints drawer', () => {
      const drawer = factory().findComponent({ name: 'AddComputerDrawer' })
      expect(drawer.props('showAgentId')).toBe(true)
    })
  })

  // Improvement 47562
  describe('Last Sync Date column', () => {
    const mountLastSyncCell = (item) =>
      shallowMount(EndpointsScope, {
        global: {
          plugins: [createPinia()],
          stubs: {
            ...localStubs,
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { slots }) {
                return () =>
                  slots.lastRefreshCallTime ? slots.lastRefreshCallTime({ item }) : null
              },
            },
          },
        },
      })

    it('is declared in tableColumns after Agent Version and labelled Last Sync Date', () => {
      const columns = factory().vm.tableColumns
      const keys = columns.map((c) => c.key)
      expect(columns.find((c) => c.key === 'lastRefreshCallTime').name).toBe('last_sync_date')
      expect(keys.indexOf('lastRefreshCallTime')).toBe(keys.indexOf('agentVersion') + 1)
    })

    it('renders the formatted lastRefreshCallTime', () => {
      expect(mountLastSyncCell({ lastRefreshCallTime: 1704067200000 }).find('td').text()).toBe(
        'DT:1704067200000'
      )
    })

    it('shows --- when the endpoint has never synced', () => {
      expect(mountLastSyncCell({ lastRefreshCallTime: null }).find('td').text()).toBe('---')
    })

    it('is enabled in the Add Endpoints drawer', () => {
      const drawer = factory().findComponent({ name: 'AddComputerDrawer' })
      expect(drawer.props('showLastSyncDate')).toBe(true)
    })
  })

  // Improvement 47562
  describe('Endpoint Group column', () => {
    const mountGroupCell = (item) =>
      shallowMount(EndpointsScope, {
        global: {
          plugins: [createPinia()],
          stubs: {
            ...localStubs,
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { slots }) {
                return () => (slots.endpointGroup ? slots.endpointGroup({ item }) : null)
              },
            },
          },
        },
      })

    it('is declared in tableColumns after Last Sync Date', () => {
      const keys = factory().vm.tableColumns.map((c) => c.key)
      expect(keys.indexOf('endpointGroup')).toBe(keys.indexOf('lastRefreshCallTime') + 1)
    })

    const renderGroupCell = async (computerGroupIds) => {
      const wrapper = mountGroupCell({ id: 1, computerGroupIds })
      await wrapper.vm.$.setupState.loadComputerGroupNames([{ computerGroupIds: [1, 2] }])
      await flushPromises()
      return wrapper
    }

    it('passes each group name separately to the pills', async () => {
      const wrapper = await renderGroupCell([1, 2])
      expect(wrapper.findComponent({ name: 'SelectedItemPills' }).props('value')).toEqual([
        'Finance',
        'Servers',
      ])
    })

    it.each([[[]], [undefined], [[99]]])('shows --- when group ids are %o', async (ids) => {
      const wrapper = await renderGroupCell(ids)
      expect(wrapper.find('td').text()).toBe('---')
    })

    it('fetches only the groups referenced by the loaded endpoints', async () => {
      const wrapper = factory()
      apiMocks.resolveComputerGroups.mockClear()
      wrapper.vm.$.setupState.handleListResponse({
        items: [
          { id: 1, computerGroupIds: [1, 2] },
          { id: 2, computerGroupIds: [2] },
          { id: 3, computerGroupIds: [] },
        ],
      })
      expect(apiMocks.resolveComputerGroups).toHaveBeenCalledWith([1, 2])
    })

    it('is offered as a search filter', () => {
      expect(factory().vm.agentIdSearchParams.map((p) => p.paramName)).toEqual([
        'agentName',
        'computer_group',
      ])
    })

    it('is enabled in the Add Endpoints drawer', () => {
      const drawer = factory().findComponent({ name: 'AddComputerDrawer' })
      expect(drawer.props('showEndpointGroup')).toBe(true)
    })

    it('fetchFn sends the criterias straight to the agents API', async () => {
      const wrapper = factory()
      await flushPromises()
      apiMocks.getDiscoveryAgentsApi.mockClear()
      await wrapper.vm.fetchFn(25, 0)
      expect(apiMocks.getDiscoveryAgentsApi).toHaveBeenCalledTimes(1)
    })
  })

  // Improvement 47529
  describe('Reboot Required column', () => {
    it('is declared in tableColumns', () => {
      const col = factory().vm.tableColumns.find((c) => c.key === 'rebootRequired')
      expect(col).toBeDefined()
      expect(col.name).toBe('reboot_required')
    })

    it('renders yes / no per endpoint', () => {
      const cells = factory()
        .findAll('td.text-ellipsis')
        .map((td) => td.text())
      expect(cells).toContain('yes')
      expect(cells).toContain('no')
    })
  })

  it('getPollerName returns --- for unknown id', () => {
    expect(factory().vm.getPollerName(999)).toBe('---')
  })

  it('getAgentSettingApi is called on mount and loading becomes false', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(apiMocks.getAgentSettingApi).toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('fetchFn loads data, remote offices and pollers', async () => {
    const wrapper = factory()
    await flushPromises()
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    expect(apiMocks.getDiscoveryAgentsApi).toHaveBeenCalled()
    expect(apiMocks.getRemoteOfficesApi).toHaveBeenCalled()
    expect(apiMocks.getDiscoverPollerConfigApi).toHaveBeenCalled()
  })

  // Bug 46251: a filtered fetch's result count must not leak into the
  // "Total End Points" header — it must stay pinned to license.usedEndpointScope.
  it('Total End Points header stays fixed when fetchFn resolves a filtered (smaller) total', async () => {
    apiMocks.getDiscoveryAgentsApi.mockResolvedValueOnce({
      items: [{ id: 1, remoteOfficeId: null, pollerId: null }],
      total: 1,
    })
    const wrapper = factory()
    await flushPromises()
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    expect(wrapper.text()).toContain('3/5')
  })

  it('getRemoteOfficeName returns name when found', async () => {
    const wrapper = factory()
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    expect(wrapper.vm.getRemoteOfficeName(100)).toBe('OfficeA')
  })

  it('getPollerName returns name when found', async () => {
    const wrapper = factory()
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    expect(wrapper.vm.getPollerName(200)).toBe('PollerA')
  })

  it('deleteFn calls deleteComputerApi and refreshes the list (which re-reads the license)', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteFn({ id: 5 })
    expect(apiMocks.deleteComputerApi).toHaveBeenCalledWith([5])
    expect(containerRefreshSpy).toHaveBeenCalled()
  })

  it('regression: computers-added from AddComputerDrawer refreshes the list (which re-reads the license)', async () => {
    const wrapper = factory()
    const addComputerDrawer = wrapper.findComponent({ name: 'AddComputerDrawer' })
    expect(addComputerDrawer.exists()).toBe(true)

    addComputerDrawer.vm.$emit('computers-added', [1, 2])
    await flushPromises()

    expect(refreshListSpy).toHaveBeenCalled()
  })

  // The license is cached app-wide since boot, so endpoints added/removed by other
  // users only show up in the count if every list load (mount, refresh button,
  // search) re-reads it.
  it('fetchFn re-reads the license so the used-count reflects other users changes', async () => {
    const wrapper = factory()
    await flushPromises()
    apiMocks.fetchLicense.mockClear()
    await wrapper.vm.fetchFn(25, 0)
    expect(apiMocks.fetchLicense).toHaveBeenCalledTimes(1)
  })

  it('fetchFn still resolves the list when the license fetch fails', async () => {
    apiMocks.fetchLicense.mockRejectedValueOnce(new Error('license down'))
    const wrapper = factory()
    await flushPromises()
    const data = await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    expect(data.items).toBeDefined()
  })

  it('applyCriteria refreshes the list (filter criteria itself is persisted by FlotoSearchBar via the page store)', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ a: 1 }] }, refresh)
    expect(refresh).toHaveBeenCalled()
  })

  // Raw page-store criteria (paramName/operator/valueType) are UI descriptors; the
  // server rejects them unless transformed into qualification rests (TFS-46196).
  const POLLER_CRITERIA = {
    displayName: 'Poller',
    paramName: 'pollerId',
    valueType: 'long',
    operator: { name: 'In', value: 'in', key: 'in' },
    value: [5],
  }

  const mountWithPersistedCriteria = async (criterias) => {
    const { usePageStore } = await import('@/state/page/pageStore')
    const pinia = createPinia()
    setActivePinia(pinia)
    usePageStore().updateSearchCriterias('agent', criterias)
    return shallowMount(EndpointsScope, {
      global: { plugins: [pinia], stubs: localStubs },
    })
  }

  it('searchCriterias reflects filter criteria persisted in the page store, surviving a remount', async () => {
    const wrapper = await mountWithPersistedCriteria([POLLER_CRITERIA])
    expect(wrapper.vm.searchCriterias.quals).toHaveLength(1)
    expect(wrapper.vm.searchCriterias.quals[0].leftOperand.key).toBe('agent.pollerId')
  })

  it('transforms persisted criteria into a qualification rest the server can parse', async () => {
    const wrapper = await mountWithPersistedCriteria([POLLER_CRITERIA])
    expect(wrapper.vm.searchCriterias.quals[0]).toMatchObject({
      type: 'RelationalQualificationRest',
      leftOperand: { type: 'PropertyOperandRest', key: 'agent.pollerId' },
      operator: 'in',
      rightOperand: {
        type: 'ValueOperandRest',
        value: { type: 'ListLongValueRest', value: [5] },
      },
    })
  })

  it('never sends a raw UI descriptor in the search payload', async () => {
    const wrapper = await mountWithPersistedCriteria([POLLER_CRITERIA])
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    const [sentCriterias] = apiMocks.getDiscoveryAgentsApi.mock.calls.at(-1)
    const searchQual = sentCriterias.quals.find((q) => q.leftOperand)
    expect(searchQual.type).toBe('RelationalQualificationRest')
    expect(searchQual).not.toHaveProperty('paramName')
    expect(searchQual).not.toHaveProperty('valueType')
  })

  it('sends no search quals when no filter is persisted', async () => {
    const wrapper = await mountWithPersistedCriteria([])
    await wrapper.vm.fetchFn(25, 0)
    await flushPromises()
    const [sentCriterias] = apiMocks.getDiscoveryAgentsApi.mock.calls.at(-1)
    // only the hardcoded endPointEnabled qual (mocked as { q: 1 })
    expect(sentCriterias.quals).toEqual([{ q: 1 }])
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('handleBulkDeleteSuccess refreshes license', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkDeleteSuccess()
    expect(apiMocks.fetchLicense).toHaveBeenCalled()
  })

  it('wires BulkActions bulk-action-error to bulkUpdateErrors', async () => {
    const wrapper = factory()
    const bulkActions = wrapper.findComponent({ name: 'BulkActions' })
    expect(bulkActions.exists()).toBe(true)
    bulkActions.vm.$emit('bulk-action-error', [{ id: 2, message: 'failed' }])
    await flushPromises()
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 2, message: 'failed' }])
  })

  it('regression: wires BulkActions bulk-delete-success to fetchLicense (bulk Remove action)', async () => {
    const wrapper = factory()
    const bulkActions = wrapper.findComponent({ name: 'BulkActions' })
    expect(bulkActions.exists()).toBe(true)
    bulkActions.vm.$emit('bulk-delete-success')
    await flushPromises()
    expect(apiMocks.fetchLicense).toHaveBeenCalled()
  })

  // Bug 48845: the drawer excludes scoped endpoints via the server-side
  // endPointEnabled flag. A client-side id list was capped by pagination (and
  // the server's 1000-row limit), so it must not be passed or fetched here.
  it('does not pass excluded-ids to AddComputerDrawer', async () => {
    const wrapper = factory()
    await flushPromises()
    const drawer = wrapper.findComponent({ name: 'AddComputerDrawer' })
    expect(drawer.props('excludedIds')).toBeUndefined()
    expect(drawer.props('moduleName')).toBe('agent')
  })

  it('does not fetch every added endpoint unpaginated on mount', async () => {
    factory()
    await flushPromises()
    expect(apiMocks.getDiscoveryAgentsApi).not.toHaveBeenCalledWith(
      expect.anything(),
      {},
      undefined,
      0
    )
  })

  it('refresh delegates to listRef.refresh()', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.listRef = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('excludedSearchParams is an array', () => {
    expect(Array.isArray(factory().vm.excludedSearchParams)).toBe(true)
  })

  // The status dot moved into ResourceListTitle's #before-title slot — it must
  // still render alongside the id.
  it('keeps the status FlotoDot in the name cell', () => {
    const rlt = factory().findComponent({ name: 'ResourceListTitle' })
    expect(rlt.findComponent({ name: 'FlotoDot' }).exists()).toBe(true)
  })
})
