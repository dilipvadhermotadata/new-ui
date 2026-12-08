import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteState = { query: {}, params: {} }
const mockRouterPush = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: mockRouteState.query, params: mockRouteState.params }),
  useRouter: () => ({ push: mockRouterPush, replace: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}_${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: `${module}.${route}`,
      params: args?.params || {},
      query: args?.query || {},
    })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockGetSupportDataApi = vi.fn().mockResolvedValue({ qualifications: [], actions: [] })
const mockCreateScenarioApi = vi.fn().mockResolvedValue({ id: 1 })
const mockGetScenarioApi = vi.fn().mockResolvedValue({
  id: 10,
  name: 'Existing Scenario',
  moduleName: 'request',
})

vi.mock('../../scenario-api', () => ({
  getSupportDataApi: (...args) => mockGetSupportDataApi(...args),
  createScenarioApi: (...args) => mockCreateScenarioApi(...args),
  getScenarioApi: (...args) => mockGetScenarioApi(...args),
}))

vi.mock('../../components/scenario-form.vue', () => ({
  default: {
    name: 'ScenarioForm',
    template: '<div class="stub-ScenarioForm" />',
    props: ['defaultValue', 'supportData', 'backRoute', 'processing'],
    emits: ['save', 'module-change'],
  },
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteState.query = {}
    mockRouteState.params = {}
  })

  const scenarioFormStub = {
    name: 'ScenarioForm',
    template: '<div class="stub-ScenarioForm" />',
    props: ['defaultValue', 'supportData', 'backRoute', 'processing'],
    emits: ['save', 'module-change'],
  }

  const mountCreate = (props = {}) =>
    shallowMount(CreateView, {
      props,
      global: { stubs: { ScenarioForm: scenarioFormStub } },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoContentLoader wrapper', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  // ── defaultScenario initialization ─────────────────────────
  it('initializes defaultScenario with type event and workflowType scenario', () => {
    const wrapper = mountCreate()
    const { defaultScenario } = wrapper.vm.$.setupState
    expect(defaultScenario.type).toBe('event')
    expect(defaultScenario.workflowType).toBe('scenario')
  })

  it('uses route.query.moduleName for defaultScenario.moduleName', () => {
    mockRouteState.query = { moduleName: 'change' }
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultScenario.moduleName).toBe('change')
  })

  it('uses moduleName prop over route when provided', () => {
    mockRouteState.query = { moduleName: 'change' }
    const wrapper = mountCreate({ moduleName: 'problem' })
    expect(wrapper.vm.$.setupState.defaultScenario.moduleName).toBe('problem')
  })

  it('falls back to REQUEST constant when no route or prop moduleName', () => {
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultScenario.moduleName).toBe('request')
  })

  // ── getSupportDataApi on mount ─────────────────────────────
  it('calls getSupportDataApi on mount without cloningId', async () => {
    mountCreate()
    await vi.waitFor(() => {
      expect(mockGetSupportDataApi).toHaveBeenCalled()
    })
  })

  it('does not call getScenarioApi when no cloningId', async () => {
    mountCreate()
    await vi.waitFor(() => mockGetSupportDataApi.mock.calls.length > 0)
    expect(mockGetScenarioApi).not.toHaveBeenCalled()
  })

  it('sets loading to false after getSupportDataApi resolves', async () => {
    const wrapper = mountCreate()
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  // ── Cloning branch ─────────────────────────────────────────
  it('calls getScenarioApi first when cloningId is in query', async () => {
    mockRouteState.query = { cloningId: '10', moduleName: 'request' }
    mountCreate()
    await vi.waitFor(() => {
      expect(mockGetScenarioApi).toHaveBeenCalledWith('request', '10')
    })
  })

  it('prefills defaultScenario from cloned model with id cleared', async () => {
    mockRouteState.query = { cloningId: '10', moduleName: 'request' }
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultScenario.name !== '')
    expect(wrapper.vm.$.setupState.defaultScenario.id).toBeUndefined()
    expect(wrapper.vm.$.setupState.defaultScenario.name).toContain('Existing Scenario')
  })

  // ── backRoute ──────────────────────────────────────────────
  it('backRoute points to scenario list for non-service-catalog', () => {
    const wrapper = mountCreate()
    const backRoute = wrapper.vm.$.setupState.backRoute
    expect(backRoute.name).toContain('scenario')
  })

  it('backRoute points to service-catalog edit for service_catalog module', () => {
    mockRouteState.query = { moduleName: 'service_catalog' }
    const wrapper = mountCreate({ parentId: 7 })
    const backRoute = wrapper.vm.$.setupState.backRoute
    expect(backRoute.name).toContain('service-catalog')
  })

  // ── handleModuleChange ─────────────────────────────────────
  it('handleModuleChange updates defaultScenario.moduleName', async () => {
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    wrapper.vm.$.setupState.handleModuleChange('problem')
    expect(wrapper.vm.$.setupState.defaultScenario.moduleName).toBe('problem')
  })

  it('handleModuleChange re-fetches support data for new module', async () => {
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    vi.clearAllMocks()
    wrapper.vm.$.setupState.handleModuleChange('problem')
    await vi.waitFor(() => {
      expect(mockGetSupportDataApi).toHaveBeenCalledWith('problem', undefined)
    })
  })

  // ── handleSave ─────────────────────────────────────────────
  it('handleSave calls createScenarioApi with scenario data', async () => {
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    await wrapper.vm.$.setupState.handleSave({ name: 'New', moduleName: 'request', actions: [] })
    expect(mockCreateScenarioApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New', moduleName: 'request' })
    )
  })

  it('handleSave navigates after successful create', async () => {
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    await wrapper.vm.$.setupState.handleSave({ name: 'New', moduleName: 'request' })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('handleSave clears processing on failure', async () => {
    mockCreateScenarioApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mountCreate()
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    wrapper.vm.$.setupState.handleSave({ name: 'New', moduleName: 'request' })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })
})
