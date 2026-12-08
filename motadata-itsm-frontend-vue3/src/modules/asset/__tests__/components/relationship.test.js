import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  resolve: vi.fn(() => ({ href: '/test' })),
  getModuleRoute: vi.fn((...args) => ({ name: 'test-route', args })),
  assetStatus: { value: [] },
  cmdbStatus: { value: [] },
  impacts: { value: [] },
  getApi: vi.fn(),
  findValueObject: vi.fn(() => null),
  ciTypes: { value: [] },
  departments: { value: [{ id: 3, name: 'Engineering' }] },
  fetchCachedUser: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    resolve: h.resolve,
  }),
  useRoute: () => ({ params: { assetType: 'asset_hardware', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: h.getModuleRoute,
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ assetStatus: h.assetStatus, cmdbStatus: h.cmdbStatus }),
}))

vi.mock('@/state/impact/helpers', () => ({
  useImpactComputed: () => ({ impacts: h.impacts }),
}))

vi.mock('@/state/department/helpers', () => ({
  useDepartmentComputed: () => ({ departments: h.departments }),
}))

vi.mock('@/state/user/helpers', () => ({
  useUserCacheMethods: () => ({ fetchCachedUser: h.fetchCachedUser }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { assetRelationshipAutoRefreshInterval: { value: 0 } } },
  }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [] },
  }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: h.ciTypes,
  }),
}))

vi.mock('@data/recursive', () => ({
  findValueObject: (...args) => h.findValueObject(...args),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
}))

vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn((m) => (m === 'cmdb' ? 'ci' : 'asset')),
}))

vi.mock('lodash/throttle', () => ({
  default: (fn) => fn,
}))

// The graph now loads one level at a time through the batched level API
// instead of pulling the whole tree, so this mock returns the keyed shape.
const mockGetRelationsApi = vi.fn().mockResolvedValue({
  relationsById: {},
  sourceDataById: { 1: { mainNodeId: null, colourCode: null } },
  missing: [],
})
const mockCreateBulkApi = vi.fn().mockResolvedValue({})
const mockDownloadApi = vi.fn().mockResolvedValue({})

vi.mock('../../asset-api', () => ({
  getApi: (...args) => h.getApi(...args),
  getAssetRelationshipsAsLevelApi: (...args) => mockGetRelationsApi(...args),
  getAssetRelationshipsAsTreeApi: vi.fn(),
  createAssetRelationshipBulkApi: (...args) => mockCreateBulkApi(...args),
  downloadAssetRelationApi: (...args) => mockDownloadApi(...args),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

vi.mock('./add-relationship-form.vue', () => ({
  default: { name: 'AddRelationshipForm', template: '<div />' },
}))

vi.mock('./relationship-provider.vue', () => ({
  default: { name: 'RelationshipProvider', template: '<slot />' },
}))

vi.mock('./relationship-graph.vue', () => ({
  default: {
    name: 'RelationshipGraph',
    template: '<div><slot name="toolbar-extra" /><slot name="list-view" /></div>',
    props: ['fullscreen', 'relations', 'source', 'moduleName', 'nodeDetails'],
  },
}))

vi.mock('./view-active-tickets-drawer.vue', () => ({
  default: { name: 'viewActiveTicketsDrawer', template: '<div />' },
}))

vi.mock('./relationship-auto-refresh-provider.vue', () => ({
  default: { name: 'AutoRefreshProvider', template: '<slot />', props: ['interval', 'disabled'] },
}))

vi.mock('@components/call-timer.vue', () => ({
  default: { name: 'CallTimer', template: '<div />' },
}))

vi.mock('../../components/relationship/add-relationship-form.vue', () => ({
  default: { name: 'AddRelationshipForm', template: '<div />' },
}))

vi.mock('../../components/relationship/relationship-provider.vue', () => ({
  default: { name: 'RelationshipProvider', template: '<slot />' },
}))

vi.mock('../../components/relationship/relationship-graph.vue', () => ({
  default: {
    name: 'RelationshipGraph',
    template: '<div><slot name="toolbar-extra" /><slot name="list-view" /></div>',
    props: ['fullscreen', 'relations', 'source', 'moduleName', 'nodeDetails'],
  },
}))

vi.mock('../../components/relationship/view-active-tickets-drawer.vue', () => ({
  default: { name: 'viewActiveTicketsDrawer', template: '<div />' },
}))

vi.mock('../../components/relationship/relationship-auto-refresh-provider.vue', () => ({
  default: { name: 'AutoRefreshProvider', template: '<slot />', props: ['interval', 'disabled'] },
}))

import Relationship from '../../components/relationship/relationship.vue'

describe('Relationship', () => {
  const defaultProps = {
    resource: { id: 1, name: 'Test Asset', assetTypeId: 1 },
    moduleName: 'asset_hardware',
    subModuleName: 'asset_hardware',
    disabled: false,
  }

  const createWrapper = (props = {}) =>
    shallowMount(Relationship, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    h.assetStatus.value = []
    h.cmdbStatus.value = []
    h.impacts.value = []
    h.findValueObject.mockReturnValue(null)
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('saves graph display settings under the asset type, not the generic asset module', async () => {
    // detail.vue passes moduleName 'asset' for every asset type; subModuleName is the real one.
    const wrapper = createWrapper({ moduleName: 'asset', subModuleName: 'asset_non_it' })
    wrapper.vm.$.setupState.loading = false
    await wrapper.vm.$nextTick()
    const graph = wrapper.findComponent({ name: 'RelationshipGraph' })
    expect(graph.exists()).toBe(true)
    expect(graph.props('moduleName')).toBe('asset_non_it')
  })

  it('has correct component name', () => {
    expect(Relationship.name).toBe('RelationShip')
  })

  it('loading defaults to true', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('showAddRelationshipForm defaults to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.showAddRelationshipForm).toBe(false)
  })

  // Fullscreen moved into the Vue Flow graph, which owns its own canvas state.
  it('does not own fullscreen state — the graph does', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.fullScreen).toBeUndefined()
  })

  it('canAddOrViewRelationship is true for asset_hardware model', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    // activeNode defaults to asset_hardware
    expect(state.canAddOrViewRelationship).toBe(true)
  })

  it('canAddOrViewRelationship is false for a model that cannot own relationships', () => {
    const wrapper = createWrapper({ subModuleName: 'user' })
    expect(wrapper.vm.$.setupState.canAddOrViewRelationship).toBe(false)
  })

  // Both clauses of the gate the old toolbar button carried.
  it('canAddRelation is true for a permitted model on an editable tab', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.canAddRelation).toBe(true)
  })

  it('canAddRelation is false when the tab is read-only', () => {
    const wrapper = createWrapper({ disabled: true })
    expect(wrapper.vm.$.setupState.canAddRelation).toBe(false)
  })

  it('canAddRelation is false for a model that cannot own relationships', () => {
    const wrapper = createWrapper({ subModuleName: 'user' })
    expect(wrapper.vm.$.setupState.canAddRelation).toBe(false)
  })

  // The local mock declares no such prop, so it arrives as an attribute.
  it('passes canAddRelation down to the graph', () => {
    const graphOf = (props) =>
      createWrapper(props)
        .findComponent({ name: 'RelationshipGraph' })
        .attributes('can-add-relation')
    expect(graphOf({})).toBe('true')
    expect(graphOf({ disabled: true })).toBe('false')
  })

  it('handleTimerCountChange updates timerCounter and increments resetTimerCount', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const prevCount = state.resetTimerCount
    state.handleTimerCountChange(5000)
    expect(state.timerCounter).toBe(5000)
    expect(state.resetTimerCount).toBe(prevCount + 1)
  })

  // The linked-tickets drawer was removed with the Vue Flow rewrite: a node
  // click now only expands or collapses, so nothing opens a record from here.
  it('no longer exposes the linked-relation drawer', () => {
    const state = createWrapper().vm.$.setupState
    expect(state.handleOpenDrawer).toBeUndefined()
    expect(state.linkedRelationData).toBeUndefined()
    expect(state.isDrawerOpen).toBeUndefined()
  })

  it('getRelations calls API and updates loadedRelations', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.getRelations()
    expect(mockGetRelationsApi).toHaveBeenCalled()
    expect(state.loadedRelations).toEqual([])
    expect(state.loading).toBe(false)
  })

  it('handleTargetTypeChanged updates currentTargetType', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleTargetTypeChanged('asset_software')
    expect(state.currentTargetType).toBe('asset_software')
  })

  it('excludedIdsMap is initialized with empty arrays', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.excludedIdsMap.asset_hardware)).toBe(true)
    expect(state.excludedIdsMap.asset_hardware).toHaveLength(0)
  })

  it('typyPrefix computed returns asset for non-cmdb module', () => {
    const wrapper = createWrapper({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.typyPrefix).toBe('asset')
  })

  it('typyPrefix computed returns ci for cmdb module', () => {
    const wrapper = createWrapper({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.typyPrefix).toBe('ci')
  })

  it('handleAddRelation calls createAssetRelationshipBulkApi', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.handleAddRelation({ targetId: 2, targetModel: 'asset_software' })
    expect(mockCreateBulkApi).toHaveBeenCalled()
  })
})

describe('Relationship graph wiring', () => {
  const props = {
    resource: { id: 1, name: 'Test Asset', displayName: 'AST-1', assetTypeId: 3 },
    moduleName: 'asset',
    subModuleName: 'asset_hardware',
    disabled: false,
  }
  const graphOf = async (extra = {}, global = {}) => {
    const wrapper = shallowMount(Relationship, { props: { ...props, ...extra }, global })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    return { wrapper, graph: wrapper.findComponent({ name: 'RelationshipGraph' }) }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    h.assetStatus.value = [{ key: 2, text: 'In Use', color: '#0f0' }]
    h.cmdbStatus.value = [{ key: 9, text: 'Live', color: '#00f' }]
    h.impacts.value = [{ id: 4, name: 'High', color: '#f00' }]
    h.findValueObject.mockReturnValue(null)
    h.ciTypes.value = []
  })

  describe('hover card rows (nodeDetails)', () => {
    it('shows status, managed-by and impact for a hardware asset', async () => {
      h.getApi.mockResolvedValue({ statusId: 2, managedById: 77, impactId: 4 })
      const { graph } = await graphOf()
      const rows = await graph.props('nodeDetails')({ model: 'asset_hardware', resourceId: 5 })
      expect(h.getApi).toHaveBeenCalledWith('asset_hardware', 5, {}, false)
      expect(rows).toEqual([
        { key: 'status', label: 'status', value: 'In Use', color: '#0f0' },
        { key: 'managed_by', label: 'managed_by', userId: 77 },
        { key: 'impact', label: 'impact', value: 'High', color: '#f00' },
      ])
    })

    it('falls back to "unassigned" and omits unknown status/impact', async () => {
      h.getApi.mockResolvedValue({ statusId: 99, managedById: null, impactId: 99 })
      const { graph } = await graphOf()
      const rows = await graph.props('nodeDetails')({ model: 'asset_hardware', resourceId: 6 })
      expect(rows).toEqual([{ key: 'managed_by', label: 'managed_by', value: 'unassigned' }])
    })

    it('shows the version for a software asset and nothing when it has none', async () => {
      h.getApi.mockResolvedValueOnce({ statusId: 2, version: '1.2' })
      h.getApi.mockResolvedValueOnce({ statusId: 2 })
      const { graph } = await graphOf()
      const details = graph.props('nodeDetails')
      expect(await details({ model: 'asset_software', resourceId: 1 })).toEqual([
        { key: 'status', label: 'status', value: 'In Use', color: '#0f0' },
        { key: 'version', label: 'version', value: '1.2' },
      ])
      expect(await details({ model: 'asset_software', resourceId: 2 })).toHaveLength(1)
    })

    it('uses the CI status list and shows ip address and manager for a CI', async () => {
      h.getApi.mockResolvedValue({ ciStatusId: 9, ipAddress: '10.0.0.1', managedById: 3 })
      const { graph } = await graphOf()
      expect(await graph.props('nodeDetails')({ model: 'cmdb', resourceId: 8 })).toEqual([
        { key: 'status', label: 'status', value: 'Live', color: '#00f' },
        { key: 'ip', label: 'ip_address', value: '10.0.0.1' },
        { key: 'managed_by', label: 'managed_by', userId: 3 },
      ])
    })

    it('does not fetch for models without a detail record', async () => {
      const { graph } = await graphOf()
      expect(await graph.props('nodeDetails')({ model: 'user_group', resourceId: 1 })).toEqual([])
      expect(h.getApi).not.toHaveBeenCalled()
      expect(h.fetchCachedUser).not.toHaveBeenCalled()
    })

    it('reads a user node from the user cache: status, department and VIP', async () => {
      h.fetchCachedUser.mockResolvedValueOnce({ blocked: false, departmentId: 3, vip: true })
      h.fetchCachedUser.mockResolvedValueOnce({ blocked: true, departmentId: 99, vip: false })
      const { graph } = await graphOf()
      const details = graph.props('nodeDetails')
      expect(await details({ model: 'user', resourceId: 1 })).toEqual([
        { key: 'status', label: 'status', value: 'active', color: 'var(--secondary-green)' },
        { key: 'department', label: 'department', value: 'Engineering' },
        { key: 'vip', label: 'vip', value: 'yes' },
      ])
      expect(h.fetchCachedUser).toHaveBeenCalledWith(1)
      expect(h.getApi).not.toHaveBeenCalled()
      // Blocked, unknown department, not VIP: the department row is skipped.
      expect(await details({ model: 'user', resourceId: 2 })).toEqual([
        { key: 'status', label: 'status', value: 'blocked', color: 'var(--secondary-red)' },
        { key: 'vip', label: 'vip', value: 'no' },
      ])
    })

    it('caches per node, retries after a failure and clears on refresh', async () => {
      h.getApi.mockRejectedValueOnce(new Error('boom'))
      h.getApi.mockResolvedValue({ statusId: 2 })
      const { wrapper, graph } = await graphOf()
      const details = graph.props('nodeDetails')
      const node = { model: 'asset_non_it', resourceId: 11 }
      expect(await details(node)).toEqual([])
      expect(await details(node)).toHaveLength(1)
      await details(node)
      expect(h.getApi).toHaveBeenCalledTimes(2)
      await wrapper.vm.$.setupState.handleRefresh()
      await details(node)
      expect(h.getApi).toHaveBeenCalledTimes(3)
    })
  })

  it('adds the asset type name to each relation handed to the graph', async () => {
    mockGetRelationsApi.mockResolvedValueOnce({
      relationsById: {
        1: [{ model: 'asset_hardware', resourceId: 2, name: 'AST-2', assetTypeId: 7 }],
      },
      sourceDataById: { 1: {} },
      missing: [],
    })
    h.findValueObject.mockReturnValue({ name: 'Laptop' })
    const { graph } = await graphOf()
    expect(graph.props('relations')[0]).toMatchObject({ resourceId: 2, assetTypeName: 'Laptop' })
  })

  it('looks CI relations up in the CI types', async () => {
    mockGetRelationsApi.mockResolvedValueOnce({
      relationsById: { 1: [{ model: 'cmdb', resourceId: 2, name: 'CI-2', assetTypeId: 7 }] },
      sourceDataById: { 1: {} },
      missing: [],
    })
    h.ciTypes.value = [{ id: 7, name: 'Server' }]
    h.findValueObject.mockImplementation((types) => types[0])
    const { graph } = await graphOf()
    expect(graph.props('relations')[0].assetTypeName).toBe('Server')
  })

  it('shows the radial graph skeleton while the first level loads', () => {
    mockGetRelationsApi.mockReturnValueOnce(new Promise(() => {}))
    const wrapper = shallowMount(Relationship, {
      props,
      global: {
        stubs: {
          FlotoContentLoader: {
            props: ['loading'],
            template: '<div><slot v-if="loading" name="waiting" /><slot v-else /></div>',
          },
          FlotoGraphSkeleton: {
            props: ['variant'],
            template: '<i class="skeleton" :data-variant="variant" />',
          },
        },
      },
    })
    expect(wrapper.find('.skeleton').attributes('data-variant')).toBe('radial')
    expect(wrapper.findComponent({ name: 'RelationshipGraph' }).exists()).toBe(false)
  })

  it('opens an asset node in a new tab from the graph node-open event', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const { graph } = await graphOf()
    graph.vm.$emit('node-open', { model: 'asset_software', resourceId: 12 })
    expect(h.getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 12, assetType: 'asset_software' },
    })
    expect(open).toHaveBeenCalledWith('/test', '_blank')
    open.mockRestore()
  })

  it('opens a CI node through the cmdb view route', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const { graph } = await graphOf()
    graph.vm.$emit('node-open', { model: 'cmdb', resourceId: 13 })
    expect(h.getModuleRoute).toHaveBeenCalledWith('cmdb', 'view', {
      params: { id: 13, ciType: 'cmdb' },
    })
    expect(open).toHaveBeenCalledTimes(1)
    open.mockRestore()
  })

  it('does not open a node that has no detail page', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const { graph } = await graphOf()
    graph.vm.$emit('node-open', { model: 'department', resourceId: 1 })
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it('builds the selected node from the relation record when a node is clicked', async () => {
    mockGetRelationsApi.mockResolvedValueOnce({
      relationsById: {
        1: [
          {
            model: 'asset_software',
            resourceId: 2,
            name: 'SW',
            displayName: 'SW-2',
            assetTypeId: 9,
          },
        ],
      },
      sourceDataById: { 1: {} },
      missing: [],
    })
    const { wrapper, graph } = await graphOf()
    graph.vm.$emit('node-click', { model: 'asset_software', resourceId: 2, label: 'x' })
    await graph.vm.$nextTick()
    // the add-relation source is the clicked node, not the opened asset
    mockCreateBulkApi.mockClear()
    await wrapper.vm.$.setupState.handleAddRelation({ targetId: 5 })
    expect(mockCreateBulkApi).toHaveBeenCalledWith(
      expect.objectContaining({ sourceId: 2, sourceModel: 'asset_software' }),
      'asset'
    )
  })

  it('opens the selected node from the toolbar view button', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    mockGetRelationsApi.mockResolvedValueOnce({
      relationsById: { 1: [{ model: 'asset_software', resourceId: 2, name: 'SW' }] },
      sourceDataById: { 1: {} },
      missing: [],
    })
    const { wrapper, graph } = await graphOf(
      {},
      {
        stubs: {
          RelationshipGraph: false,
          MTooltip: { template: '<div><slot name="trigger" /></div>' },
          MButton: { template: '<button class="view" @click="$emit(\'click\')" />' },
        },
      }
    )
    expect(wrapper.find('button.view').exists()).toBe(false)
    graph.vm.$emit('node-click', { model: 'asset_software', resourceId: 2 })
    await wrapper.vm.$nextTick()
    await wrapper.find('button.view').trigger('click')
    expect(h.getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 2, assetType: 'asset_software' },
    })
    expect(open).toHaveBeenCalledWith('/test', '_blank')
    open.mockRestore()
  })

  it('lists the opened asset relations and refreshes its level on remove', async () => {
    const { wrapper } = await graphOf({}, { stubs: { RelationshipGraph: false } })
    const list = wrapper.findComponent({ name: 'RelationshipList' })
    expect(list.exists()).toBe(true)
    mockGetRelationsApi.mockClear()
    list.vm.$emit('remove')
    await vi.waitFor(() => expect(mockGetRelationsApi).toHaveBeenCalled())
    expect(mockGetRelationsApi.mock.calls[0][0]).toBe('asset_hardware')
    expect(mockGetRelationsApi.mock.calls[0][1]).toEqual([1])
  })
})
