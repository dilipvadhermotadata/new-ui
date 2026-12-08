import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteParams = { moduleName: 'request' }
const mockRouteQuery = { cloningId: undefined }
const mockRouterPush = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: mockRouteParams, query: mockRouteQuery }),
  useRouter: () => ({ push: mockRouterPush, replace: vi.fn() }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: `${module}.${route}`,
      params: args?.params || {},
    })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockGetSupportDataApi = vi.fn().mockResolvedValue({ qualifications: [] })
const mockCreateChangeModelApi = vi.fn().mockResolvedValue({ id: 1 })
const mockGetChangeModelApi = vi.fn().mockResolvedValue({
  id: 10,
  name: 'Existing Model',
  moduleName: 'request',
  states: [],
  enabled: true,
})

vi.mock('../../change-model-api', () => ({
  getSupportDataApi: (...args) => mockGetSupportDataApi(...args),
  createChangeModelApi: (...args) => mockCreateChangeModelApi(...args),
  getChangeModelApi: (...args) => mockGetChangeModelApi(...args),
}))

vi.mock('../../components/change-model-form.vue', () => ({
  default: {
    name: 'ChangeModelForm',
    template: '<div class="stub-ChangeModelForm" />',
    props: ['defaultValue', 'supportData', 'processing', 'backRoute'],
    emits: ['save', 'module-change'],
  },
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteParams.moduleName = 'request'
    mockRouteQuery.cloningId = undefined
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoContentLoader wrapper', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  // ── Setup without cloningId ────────────────────────────────
  it('calls getSupportDataApi on mount without cloningId', async () => {
    shallowMount(CreateView)
    await vi.waitFor(() => {
      expect(mockGetSupportDataApi).toHaveBeenCalled()
    })
  })

  it('does not call getChangeModelApi when no cloningId', async () => {
    shallowMount(CreateView)
    await vi.waitFor(() => mockGetSupportDataApi.mock.calls.length > 0)
    expect(mockGetChangeModelApi).not.toHaveBeenCalled()
  })

  it('sets loading to false after getSupportDataApi resolves', async () => {
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  it('initializes defaultData.moduleName from route params', () => {
    mockRouteParams.moduleName = 'change'
    const wrapper = shallowMount(CreateView)
    expect(wrapper.vm.$.setupState.defaultData.moduleName).toBe('change')
  })

  it('initializes defaultData.enabled to true', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.vm.$.setupState.defaultData.enabled).toBe(true)
  })

  it('initializes defaultData.states to empty array', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.vm.$.setupState.defaultData.states).toEqual([])
  })

  // ── Cloning branch ─────────────────────────────────────────
  it('calls getChangeModelApi first when cloningId is set', async () => {
    mockRouteQuery.cloningId = '10'
    shallowMount(CreateView)
    await vi.waitFor(() => {
      expect(mockGetChangeModelApi).toHaveBeenCalledWith('10')
    })
  })

  it('prefills defaultData from cloned model with id cleared', async () => {
    mockRouteQuery.cloningId = '10'
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultData.name !== undefined)
    expect(wrapper.vm.$.setupState.defaultData.id).toBeUndefined()
    expect(wrapper.vm.$.setupState.defaultData.name).toContain('Existing Model')
  })

  it('also calls getSupportDataApi after cloning fetch', async () => {
    mockRouteQuery.cloningId = '10'
    shallowMount(CreateView)
    await vi.waitFor(() => {
      expect(mockGetSupportDataApi).toHaveBeenCalled()
    })
  })

  // ── backRoute ──────────────────────────────────────────────
  it('backRoute points to change-model list for non-service-catalog', () => {
    mockRouteParams.moduleName = 'request'
    const wrapper = shallowMount(CreateView)
    const backRoute = wrapper.vm.$.setupState.backRoute
    expect(backRoute.name).toContain('change-model')
  })

  // ── handleModuleChange ─────────────────────────────────────
  it('handleModuleChange updates defaultData.moduleName', async () => {
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    wrapper.vm.$.setupState.handleModuleChange('problem')
    expect(wrapper.vm.$.setupState.defaultData.moduleName).toBe('problem')
  })

  it('handleModuleChange re-fetches support data for new module', async () => {
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    vi.clearAllMocks()
    wrapper.vm.$.setupState.handleModuleChange('problem')
    await vi.waitFor(() => {
      expect(mockGetSupportDataApi).toHaveBeenCalledWith('problem', undefined)
    })
  })

  // ── handleSave ─────────────────────────────────────────────
  it('handleSave calls createChangeModelApi with form data', async () => {
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    await wrapper.vm.$.setupState.handleSave({ name: 'New Model', moduleName: 'request', states: [] })
    expect(mockCreateChangeModelApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New Model', moduleName: 'request' })
    )
  })

  it('handleSave navigates to backRoute after success', async () => {
    const wrapper = shallowMount(CreateView)
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    await wrapper.vm.$.setupState.handleSave({ name: 'New', moduleName: 'request', states: [] })
    expect(mockRouterPush).toHaveBeenCalled()
  })
})
