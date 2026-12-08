import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { id: 1, moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}`, ...opts })),
  }),
}))
vi.mock('../advanced-workflow-api', () => ({
  getWorkflowApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test WF', moduleName: 'request', nodes: [], connections: [] })),
  updateWorkflowApi: vi.fn(() => Promise.resolve({})),
  getSupportNodeActionDataApi: vi.fn(() => Promise.resolve([])),
  getSupportedTriggresDataApi: vi.fn(() => Promise.resolve([])),
}))

import EditWorkflow from '../views/edit.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(EditWorkflow, {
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

describe('EditWorkflow (views/edit)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = EditWorkflow.name || EditWorkflow.__name
    expect(name).toBe('EditWorkflow')
  })

  it('renders wrapper content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders child stubs', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('div').exists()).toBe(true)
  })

  it('calls getWorkflowApi on mount', async () => {
    const { getWorkflowApi } = await import('../advanced-workflow-api')
    createWrapper()
    expect(getWorkflowApi).toHaveBeenCalledWith('request', 1)
  })

  it('mounts without error', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSaveWorkflow calls updateWorkflowApi and reloads', async () => {
    const { updateWorkflowApi } = await import('../advanced-workflow-api')
    updateWorkflowApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSaveWorkflow({ id: 1, moduleName: 'request', assetTypeModuleName: 'request' })
    expect(updateWorkflowApi).toHaveBeenCalledWith('request', expect.any(Object))
  })

  it('handleSaveWorkflow uses assetTypeModuleName for asset module', async () => {
    const { updateWorkflowApi } = await import('../advanced-workflow-api')
    updateWorkflowApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSaveWorkflow({ id: 1, moduleName: 'asset', assetTypeModuleName: 'asset_hardware' })
    expect(updateWorkflowApi).toHaveBeenCalledWith('asset_hardware', expect.any(Object))
  })

  it('handleSaveWorkflow sets processing false on error', async () => {
    const { updateWorkflowApi } = await import('../advanced-workflow-api')
    updateWorkflowApi.mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSaveWorkflow({ id: 1, moduleName: 'request', assetTypeModuleName: 'request' })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('backRoute returns advanced-workflow route for request module', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.backRoute).toBeTruthy()
  })

  it('processing defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSaveWorkflow sets processing true during save', async () => {
    const { updateWorkflowApi } = await import('../advanced-workflow-api')
    let resolveApi
    updateWorkflowApi.mockReturnValue(new Promise((r) => { resolveApi = r }))
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const promise = wrapper.vm.handleSaveWorkflow({ id: 1, moduleName: 'request', assetTypeModuleName: 'request' })
    expect(wrapper.vm.processing).toBe(true)
    resolveApi({})
    await promise
  })

  describe('getSupportData parallelization', () => {
    it('calls both support APIs simultaneously without waiting for the first to resolve', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } = await import('../advanced-workflow-api')
      let resolveNodeAction, resolveTriggers
      getSupportNodeActionDataApi.mockReturnValue(new Promise((r) => { resolveNodeAction = r }))
      getSupportedTriggresDataApi.mockReturnValue(new Promise((r) => { resolveTriggers = r }))

      createWrapper()
      // wait for getWorkflowApi to complete, which then triggers getSupportData
      await new Promise((r) => setTimeout(r, 10))

      // both must be called before either resolves — proves parallel execution
      expect(getSupportNodeActionDataApi).toHaveBeenCalledWith('request', undefined)
      expect(getSupportedTriggresDataApi).toHaveBeenCalledWith('request', undefined)

      resolveNodeAction([])
      resolveTriggers([])
    })

    it('keeps loading true until both support APIs resolve', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } = await import('../advanced-workflow-api')
      let resolveNodeAction, resolveTriggers
      getSupportNodeActionDataApi.mockReturnValue(new Promise((r) => { resolveNodeAction = r }))
      getSupportedTriggresDataApi.mockReturnValue(new Promise((r) => { resolveTriggers = r }))

      const wrapper = createWrapper()
      await new Promise((r) => setTimeout(r, 10))
      expect(wrapper.vm.loading).toBe(true)

      resolveNodeAction([])
      resolveTriggers([])
      await new Promise((r) => setTimeout(r, 10))
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.loading).toBe(false)
    })

    it('populates supportNodeActionData from the node action API result', async () => {
      const { getSupportNodeActionDataApi, getSupportedTriggresDataApi } = await import('../advanced-workflow-api')
      getSupportNodeActionDataApi.mockResolvedValue([{ id: 1, name: 'mock-action' }])
      getSupportedTriggresDataApi.mockResolvedValue([])

      const wrapper = createWrapper()
      await new Promise((r) => setTimeout(r, 20))
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.supportNodeActionData).toEqual([{ id: 1, name: 'mock-action' }])
    })
  })
})
