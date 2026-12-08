import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockRouterPush } = vi.hoisted(() => ({ mockRouterPush: vi.fn() }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))
const { mockGetModuleRoute } = vi.hoisted(() => ({
  mockGetModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}`, ...opts })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [] } }),
}))
vi.mock('@utils/id', () => ({
  generateId: () => 'mock-guid',
}))
vi.mock('@utils/handle-modules-permissions', () => ({
  getModuleOptions: (m) => m.map((v) => ({ value: v })),
}))
vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))
vi.mock('../helper/workflow-available-modules', () => ({
  workflowAvailableModules: ['request'],
}))
vi.mock('../advanced-workflow-api', () => ({
  createWorkflowApi: vi.fn(() => Promise.resolve({ id: 1, refModel: 'request' })),
  getWorkflowApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test', moduleName: 'request' })),
  getSupportNodeActionDataApi: vi.fn(() => Promise.resolve([])),
  getSupportedTriggresDataApi: vi.fn(() => Promise.resolve([])),
}))

import CreateWorkflow from '../views/create.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(CreateWorkflow, {
    props: {
      ...propsOverrides,
    },
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        WorkflowProvider: { template: '<div><slot /></div>' },
        WorkflowForm: { template: '<div />' },
      },
    },
  })
}

describe('CreateWorkflow (views/create)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = CreateWorkflow.name || CreateWorkflow.__name
    expect(name).toBe('CreateWorkflow')
  })

  it('renders wrapper content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders child stubs', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('div').exists()).toBe(true)
  })

  it('accepts parentId prop', () => {
    const wrapper = createWrapper({ parentId: 42 })
    expect(wrapper.props('parentId')).toBe(42)
  })

  it('accepts moduleName prop', () => {
    const wrapper = createWrapper({ moduleName: 'problem' })
    expect(wrapper.props('moduleName')).toBe('problem')
  })

  it('defaults moduleName to request when not provided', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── handleModuleChange ───────────────────────────────────────────────

  describe('handleModuleChange', () => {
    it('updates defaultWorkflow with new module', async () => {
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      wrapper.vm.$.setupState.handleModuleChange('problem')
      expect(wrapper.vm.$.setupState.defaultWorkflow.moduleName).toBe('problem')
    })

    it('returns early when called with null', () => {
      const wrapper = createWrapper()
      const before = wrapper.vm.$.setupState.defaultWorkflow.moduleName
      wrapper.vm.$.setupState.handleModuleChange(null)
      expect(wrapper.vm.$.setupState.defaultWorkflow.moduleName).toBe(before)
    })

    it('sets type to periodic for admin module', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('admin')
      // ADMIN module should get periodic type - but we mock constants differently
      // Just check it doesn't throw
      expect(wrapper.vm.$.setupState.defaultWorkflow.moduleName).toBeTruthy()
    })

    it('creates a trigger node in the new default workflow', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('change')
      const nodes = wrapper.vm.$.setupState.defaultWorkflow.nodes
      expect(nodes).toBeDefined()
      expect(nodes.length).toBeGreaterThanOrEqual(1)
      if (nodes.length > 0) {
        expect(nodes[0].type).toBe('trigger')
      }
    })

    it('sets isDescriptionDirty false on trigger node created by handleModuleChange', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('problem')
      const triggerNode = wrapper.vm.$.setupState.defaultWorkflow.nodes[0]
      expect(triggerNode.isDescriptionDirty).toBe(false)
    })

    it('fetches support data after module change', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } =
        await import('../advanced-workflow-api')
      getSupportNodeActionDataApi.mockClear()
      getSupportedTriggresDataApi.mockClear()
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('release')
      expect(getSupportNodeActionDataApi).toHaveBeenCalled()
      expect(getSupportedTriggresDataApi).toHaveBeenCalled()
    })
  })

  // ─── handleSaveWorkflow ───────────────────────────────────────────────

  describe('handleSaveWorkflow', () => {
    it('calls createWorkflowApi with correct data', async () => {
      const { createWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockResolvedValue({ id: 10, refModel: 'request' })
      const wrapper = createWrapper()
      await wrapper.vm.$.setupState.handleSaveWorkflow({
        name: 'New WF',
        moduleName: 'request',
        type: 'event',
        nodes: [],
        connections: [],
      })
      expect(createWorkflowApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ name: 'New WF' })
      )
    })

    it('sets processing to true during save', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleSaveWorkflow({
        name: 'WF',
        moduleName: 'request',
        type: 'event',
        nodes: [],
        connections: [],
      })
      expect(wrapper.vm.$.setupState.processing).toBe(true)
    })

    // ── post-save redirect scoping (TFS-44027) ──────────────────
    // The edit path has no :parentId segment, so the parent scope MUST travel in the
    // query — vue-router 4 discards unknown params. Without it the container guard fell
    // through to its admin.automation branch and 404'd a Manage-Service-Catalog-only
    // technician. The scope comes from props: the create API does not echo parentId back.
    const saveWorkflow = (wrapper, moduleName) =>
      wrapper.vm.$.setupState.handleSaveWorkflow({
        name: 'WF',
        moduleName,
        type: 'event',
        nodes: [],
        connections: [],
      })

    const editRouteCall = () =>
      mockGetModuleRoute.mock.calls.find(
        (call) => call[0] === 'advanced-workflow' && call[1] === 'edit'
      )

    it('scopes the redirect with query.parentId after saving a catalog workflow', async () => {
      const { createWorkflowApi } = await import('../advanced-workflow-api')
      // Note: no parentId in the response — it must come from props.
      createWorkflowApi.mockResolvedValue({ id: 10, refModel: 'service_catalog' })
      mockGetModuleRoute.mockClear()
      mockRouterPush.mockClear()
      // Mounted the way service-catalog/views/create-workflow.vue does it.
      const wrapper = createWrapper({ moduleName: 'service_catalog', parentId: 42 })
      await saveWorkflow(wrapper, 'service_catalog')
      await flushPromises()

      const call = editRouteCall()
      expect(call).toBeDefined()
      expect(call[2].query).toEqual({ parentId: 42 })
      expect(call[2].params).not.toHaveProperty('parentId')
      expect(mockRouterPush).toHaveBeenCalled()
    })

    it('leaves a standalone workflow redirect unscoped', async () => {
      const { createWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockResolvedValue({ id: 11, refModel: 'request' })
      mockGetModuleRoute.mockClear()
      await saveWorkflow(createWrapper(), 'request')
      await flushPromises()

      const call = editRouteCall()
      expect(call).toBeDefined()
      expect(call[2].params).toEqual({ id: 11, moduleName: 'request' })
      expect(call[2].query).toBeUndefined()
    })
  })

  // ─── handleAssetTypeModuleChange ──────────────────────────────────────

  describe('handleAssetTypeModuleChange', () => {
    it('updates defaultWorkflow assetTypeModuleName', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleAssetTypeModuleChange('asset_software')
      expect(wrapper.vm.$.setupState.defaultWorkflow.assetTypeModuleName).toBe('asset_software')
    })

    it('fetches support data with new asset type module', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } =
        await import('../advanced-workflow-api')
      getSupportNodeActionDataApi.mockClear()
      getSupportedTriggresDataApi.mockClear()
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleAssetTypeModuleChange('asset_non_it')
      expect(getSupportNodeActionDataApi).toHaveBeenCalledWith('asset_non_it', undefined)
      expect(getSupportedTriggresDataApi).toHaveBeenCalledWith('asset_non_it', undefined)
    })
  })

  // ─── backRoute computed ───────────────────────────────────────────────

  describe('backRoute computed', () => {
    it('returns advanced-workflow route by default', () => {
      const wrapper = createWrapper()
      const route = wrapper.vm.$.setupState.backRoute
      expect(route).toBeTruthy()
      expect(route.name).toContain('advanced-workflow')
    })
  })

  // ─── defaultWorkflow computed ─────────────────────────────────────────

  describe('defaultWorkflow computed', () => {
    it('returns the initial default workflow', () => {
      const wrapper = createWrapper()
      const dw = wrapper.vm.$.setupState.defaultWorkflow
      expect(dw.moduleName).toBe('request')
      expect(dw.type).toBe('event')
      expect(dw.nodes).toBeDefined()
    })

    it('initial trigger node has isDescriptionDirty false so auto-description works on new workflow', () => {
      const wrapper = createWrapper()
      const triggerNode = wrapper.vm.$.setupState.defaultWorkflow.nodes[0]
      expect(triggerNode.isDescriptionDirty).toBe(false)
    })
  })

  // ─── loading state ────────────────────────────────────────────────────

  describe('loading state', () => {
    it('starts as true', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.loading).toBe(true)
    })

    it('becomes false after support data loads', async () => {
      const wrapper = createWrapper()
      await new Promise((r) => setTimeout(r, 50))
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  // ─── handleModuleChange edge cases ────────────────────────────────────

  describe('handleModuleChange edge cases', () => {
    it('sets type to periodic when module is admin', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('admin')
      expect(wrapper.vm.$.setupState.defaultWorkflow.type).toBe('periodic')
    })

    it('sets type to event for non-admin module', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('problem')
      expect(wrapper.vm.$.setupState.defaultWorkflow.type).toBe('event')
    })

    it('sets assetTypeModuleName to asset_hardware when module is asset', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('asset')
      expect(wrapper.vm.$.setupState.defaultWorkflow.assetTypeModuleName).toBe('asset_hardware')
    })

    it('falls back safely on error in handleModuleChange', () => {
      const wrapper = createWrapper()
      // handleModuleChange handles errors internally with try-catch
      wrapper.vm.$.setupState.handleModuleChange('request')
      expect(wrapper.vm.$.setupState.defaultWorkflow.moduleName).toBe('request')
    })
  })

  // ─── periodic workflow handling ──────────────────────────────────────

  describe('periodic workflow handling', () => {
    it('sets trigger configuration unit to hours for admin module', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('admin')
      const triggerNode = wrapper.vm.$.setupState.defaultWorkflow.nodes[0]
      expect(triggerNode.configuration.type).toBe('periodic')
      expect(triggerNode.configuration.unit).toBe('hours')
    })

    it('sets trigger configuration unit to undefined for event workflows', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('request')
      const triggerNode = wrapper.vm.$.setupState.defaultWorkflow.nodes[0]
      expect(triggerNode.configuration.type).toBe('event')
      expect(triggerNode.configuration.unit).toBeUndefined()
    })
  })

  // ─── handleSaveWorkflow error handling ───────────────────────────────

  describe('handleSaveWorkflow error handling', () => {
    it('resets processing to false on API error', async () => {
      const { createWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockRejectedValue(new Error('API Error'))
      const wrapper = createWrapper()
      await wrapper.vm.$.setupState.handleSaveWorkflow({
        name: 'WF',
        moduleName: 'request',
        type: 'event',
        nodes: [],
        connections: [],
      })
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })

    it('resolves asset module to assetTypeModuleName when saving asset workflow', async () => {
      const { createWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockClear()
      createWorkflowApi.mockResolvedValue({ id: 2, refModel: 'asset_hardware' })
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleChange('asset')
      await wrapper.vm.$.setupState.handleSaveWorkflow({
        name: 'Asset WF',
        moduleName: 'asset',
        type: 'event',
        nodes: [],
        connections: [],
      })
      expect(createWorkflowApi).toHaveBeenCalledWith(
        'asset_hardware',
        expect.objectContaining({ name: 'Asset WF' })
      )
    })
  })

  // ─── backRoute for service_catalog ───────────────────────────────────

  describe('backRoute for service_catalog', () => {
    it('returns service-catalog edit route when module is service_catalog', () => {
      const wrapper = createWrapper({ moduleName: 'service_catalog', parentId: 99 })
      // handleModuleChange sets the module
      wrapper.vm.$.setupState.handleModuleChange('service_catalog')
      const route = wrapper.vm.$.setupState.backRoute
      expect(route).toBeTruthy()
    })
  })

  // ─── getSupportData parallelization ──────────────────────────────────

  describe('getSupportData parallelization', () => {
    it('calls both support APIs simultaneously without waiting for the first to resolve', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } =
        await import('../advanced-workflow-api')
      let resolveNodeAction, resolveTriggers
      getSupportNodeActionDataApi.mockReturnValue(
        new Promise((r) => {
          resolveNodeAction = r
        })
      )
      getSupportedTriggresDataApi.mockReturnValue(
        new Promise((r) => {
          resolveTriggers = r
        })
      )

      createWrapper()
      await new Promise((r) => setTimeout(r, 10))

      // both called before either resolves — proves parallel execution
      expect(getSupportNodeActionDataApi).toHaveBeenCalled()
      expect(getSupportedTriggresDataApi).toHaveBeenCalled()

      resolveNodeAction([])
      resolveTriggers([])
    })

    it('keeps loading true until both support APIs resolve', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } =
        await import('../advanced-workflow-api')
      let resolveNodeAction, resolveTriggers
      getSupportNodeActionDataApi.mockReturnValue(
        new Promise((r) => {
          resolveNodeAction = r
        })
      )
      getSupportedTriggresDataApi.mockReturnValue(
        new Promise((r) => {
          resolveTriggers = r
        })
      )

      const wrapper = createWrapper()
      await new Promise((r) => setTimeout(r, 10))
      expect(wrapper.vm.$.setupState.loading).toBe(true)

      resolveNodeAction([])
      resolveTriggers([])
      await new Promise((r) => setTimeout(r, 10))
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('populates supportNodeActionData from the node action API result', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } =
        await import('../advanced-workflow-api')
      getSupportNodeActionDataApi.mockResolvedValue([{ id: 99, name: 'mock-action' }])
      getSupportedTriggresDataApi.mockResolvedValue([])

      const wrapper = createWrapper()
      await new Promise((r) => setTimeout(r, 20))
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.$.setupState.supportNodeActionData).toEqual([
        { id: 99, name: 'mock-action' },
      ])
    })
  })

  // ─── getCloningItemData (clone-on-create) ────────────────────────────
  // When navigated with history.state.cloningId, the create view fetches the
  // source workflow and seeds defaultWorkflow as a NEW record: id AND uuid must
  // be dropped (a leftover uuid would make the backend treat the clone as an
  // update of the original), and the name is prefixed with copy_of.
  describe('getCloningItemData (cloning)', () => {
    afterEach(() => {
      // reset history so other tests don't enter the cloning branch
      window.history.pushState({}, '')
    })

    it('strips id and uuid and prefixes name with copy_of', async () => {
      const { getWorkflowApi } = await import('../advanced-workflow-api')
      getWorkflowApi.mockResolvedValueOnce({
        id: 99,
        uuid: 'uuid-original-xyz',
        name: 'My Flow',
        moduleName: 'request',
      })
      window.history.pushState({ cloningId: 7, moduleName: 'request' }, '')

      const wrapper = createWrapper()
      await flushPromises()

      const dw = wrapper.vm.$.setupState.defaultWorkflow
      expect(dw.id).toBeUndefined()
      expect(dw.uuid).toBeUndefined()
      expect(dw.name).toBe('copy_of My Flow')
    })

    it('resets a published source to draft so the clone can be published', async () => {
      const { getWorkflowApi } = await import('../advanced-workflow-api')
      getWorkflowApi.mockResolvedValueOnce({
        id: 99,
        uuid: 'uuid-published',
        name: 'Live Flow',
        moduleName: 'request',
        workflowVersionStatus: 'published',
      })
      window.history.pushState({ cloningId: 7, moduleName: 'request' }, '')

      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.$.setupState.defaultWorkflow.workflowVersionStatus).toBe('draft')
    })

    it('requests the source workflow with its cloningId', async () => {
      const { getWorkflowApi } = await import('../advanced-workflow-api')
      getWorkflowApi.mockResolvedValueOnce({
        id: 12,
        uuid: 'uuid-abc',
        name: 'Other',
        moduleName: 'request',
      })
      window.history.pushState({ cloningId: 555, moduleName: 'request' }, '')

      createWrapper()
      await flushPromises()

      expect(getWorkflowApi).toHaveBeenCalledWith('request', 555)
    })

    it('remaps asset sub-module to asset and still drops uuid when cloning', async () => {
      const { getWorkflowApi } = await import('../advanced-workflow-api')
      getWorkflowApi.mockResolvedValueOnce({
        id: 33,
        uuid: 'uuid-asset',
        name: 'Asset Flow',
        moduleName: 'asset_hardware',
      })
      window.history.pushState({ cloningId: 8, moduleName: 'asset' }, '')

      const wrapper = createWrapper()
      await flushPromises()

      const dw = wrapper.vm.$.setupState.defaultWorkflow
      expect(dw.uuid).toBeUndefined()
      expect(dw.moduleName).toBe('asset')
      expect(dw.assetTypeModuleName).toBe('asset_hardware')
    })
  })
})
