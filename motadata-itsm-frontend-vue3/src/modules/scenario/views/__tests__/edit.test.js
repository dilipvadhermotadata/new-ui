import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteParams = { moduleName: 'request', id: '5' }
const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: mockRouteParams }),
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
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

const mockGetScenarioApi = vi.fn()
const mockGetSupportDataApi = vi.fn().mockResolvedValue({ qualifications: [], actions: [] })
const mockUpdateScenarioApi = vi.fn().mockResolvedValue({ id: 5 })

vi.mock('../../scenario-api', () => ({
  getScenarioApi: (...args) => mockGetScenarioApi(...args),
  getSupportDataApi: (...args) => mockGetSupportDataApi(...args),
  updateScenarioApi: (...args) => mockUpdateScenarioApi(...args),
}))

vi.mock('../../components/scenario-form.vue', () => ({
  default: {
    name: 'ScenarioForm',
    template: '<div class="stub-ScenarioForm" />',
    props: ['defaultValue', 'supportData', 'backRoute', 'processing'],
    emits: ['save'],
  },
}))

describe('views/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteParams.moduleName = 'request'
    mockRouteParams.id = '5'
    mockGetScenarioApi.mockResolvedValue({
      id: 5,
      name: 'Existing Scenario',
      moduleName: 'request',
    })
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoContentLoader wrapper', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  // ── getScenarioApi on mount ────────────────────────────────
  it('calls getScenarioApi with moduleName and id from route params', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    shallowMount(EditView)
    expect(mockGetScenarioApi).toHaveBeenCalledWith('request', '5')
  })

  it('populates defaultScenario after getScenarioApi resolves', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.defaultScenario.id).toBe(5)
    })
    expect(wrapper.vm.$.setupState.defaultScenario.name).toBe('Existing Scenario')
  })

  it('calls getSupportDataApi after getScenarioApi resolves', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    shallowMount(EditView)
    await vi.waitFor(() => mockGetSupportDataApi.mock.calls.length > 0)
    expect(mockGetSupportDataApi).toHaveBeenCalled()
  })

  it('sets loading to false after support data loads', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  it('redirects to 404 when getScenarioApi rejects', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    mockGetScenarioApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(EditView)
    await vi.waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
    })
  })

  // ── handleSave ─────────────────────────────────────────────
  it('handleSave calls updateScenarioApi with moduleName and scenario data', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultScenario.id !== undefined)
    await wrapper.vm.$.setupState.handleSave({ id: 5, moduleName: 'request', name: 'Updated' })
    expect(mockUpdateScenarioApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ id: 5 })
    )
  })

  it('handleSave navigates after successful update', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultScenario.id !== undefined)
    await wrapper.vm.$.setupState.handleSave({ id: 5, moduleName: 'request' })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('handleSave clears processing on failure', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    mockUpdateScenarioApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultScenario.id !== undefined)
    wrapper.vm.$.setupState.handleSave({ id: 5, moduleName: 'request' })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })
})
