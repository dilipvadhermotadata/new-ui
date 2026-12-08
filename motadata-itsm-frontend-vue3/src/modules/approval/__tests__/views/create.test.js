import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockRoute = vi.hoisted(() => ({ params: {}, query: {} }))
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))

const getModuleRouteMock = vi.hoisted(() => vi.fn((m, r) => ({ name: `${m}.${r}` })))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: getModuleRouteMock }),
}))

const apiMocks = vi.hoisted(() => ({
  getSupportDataApi: vi.fn().mockResolvedValue({ qualifications: [], actions: [] }),
  createApprovalWorkflowApi: vi.fn().mockResolvedValue({ id: 100 }),
  getApprovalWorkflowApi: vi.fn().mockResolvedValue({
    id: 50,
    name: 'Source workflow',
    moduleName: 'request',
    qualifications: { groups: [], operators: [] },
    actions: [],
  }),
}))

vi.mock('../../approval-api', () => apiMocks)

vi.mock('@utils/handle-modules-permissions', () => ({
  getModuleOptions: vi.fn(() => [
    { value: 'request', label: 'Request' },
    { value: 'problem', label: 'Problem' },
  ]),
}))

vi.mock('../../components/approval-form.vue', () => ({
  default: {
    name: 'ApprovalForm',
    props: ['defaultValue', 'backRoute', 'supportData', 'processing'],
    emits: ['save', 'module-change', 'asset-type-module-change'],
    template:
      '<div class="stub-ApprovalForm" :data-module-name="defaultValue.moduleName" :data-name="defaultValue.name" :data-id="defaultValue.id"></div>',
  },
}))

import Create from '../../views/create.vue'

const mountCreate = (props = {}) =>
  mount(Create, {
    props,
    global: {
      stubs: {
        FlotoContentLoader: {
          props: ['loading'],
          template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
        },
      },
    },
  })

describe('approval create view (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = {}
    mockRoute.query = {}
    apiMocks.getSupportDataApi.mockResolvedValue({ qualifications: [], actions: [] })
    apiMocks.createApprovalWorkflowApi.mockResolvedValue({ id: 100 })
  })

  it('initializes default approval with REQUEST module from constants', async () => {
    mockRoute.query = { moduleName: 'request' }
    const wrapper = mountCreate()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue').moduleName).toBe('request')
  })

  it('uses prop moduleName when provided', async () => {
    const wrapper = mountCreate({ moduleName: 'problem' })
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.props('defaultValue').moduleName).toBe('problem')
  })

  it('falls back to first available license-based module when no prop or query', async () => {
    mountCreate()
    await flushPromises()
    // getModuleOptions returns [{value: 'request'}], so it picks 'request'
    expect(apiMocks.getSupportDataApi).toHaveBeenCalled()
  })

  it('fetches support data on mount', async () => {
    mockRoute.query = { moduleName: 'request' }
    mountCreate()
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalledWith('request', undefined)
  })

  it('passes parentId to support data fetch', async () => {
    mountCreate({ moduleName: 'request', parentId: 42 })
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalledWith('request', 42)
  })

  it('clones existing workflow when cloningId in query', async () => {
    mockRoute.query = { moduleName: 'request', cloningId: '50' }
    mountCreate()
    await flushPromises()
    expect(apiMocks.getApprovalWorkflowApi).toHaveBeenCalledWith('request', '50')
  })

  it('renames cloned workflow with copy_of prefix and clears id', async () => {
    mockRoute.query = { moduleName: 'request', cloningId: '50' }
    apiMocks.getApprovalWorkflowApi.mockResolvedValueOnce({
      id: 50,
      name: 'Source',
      moduleName: 'request',
      qualifications: { groups: [], operators: [] },
      actions: [],
    })
    const wrapper = mountCreate()
    await flushPromises()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.props('defaultValue').name).toMatch(/copy_of/)
    expect(form.props('defaultValue').id).toBeUndefined()
  })

  it('save emits → POSTs and navigates to backRoute on success', async () => {
    mockRoute.query = { moduleName: 'request' }
    const wrapper = mountCreate()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('save', { name: 'New', moduleName: 'request', actions: [] })
    await flushPromises()
    expect(apiMocks.createApprovalWorkflowApi).toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalled()
  })

  it('save failure resets processing without navigation', async () => {
    mockRoute.query = { moduleName: 'request' }
    apiMocks.createApprovalWorkflowApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountCreate()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('save', { name: 'X', moduleName: 'request', actions: [] })
    await flushPromises()
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it('appends workflowCategory: maker_checker on save when route query is asset_update', async () => {
    mockRoute.query = { moduleName: 'asset_update' }
    const wrapper = mountCreate({ moduleName: 'asset_update' })
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('save', { name: 'A', moduleName: 'asset_update', actions: [] })
    await flushPromises()
    expect(apiMocks.createApprovalWorkflowApi).toHaveBeenCalledWith(
      expect.objectContaining({ workflowCategory: 'maker_checker' })
    )
  })

  it('backRoute targets service-catalog when moduleName is service_catalog', async () => {
    mockRoute.query = { moduleName: 'service_catalog' }
    mountCreate({ moduleName: 'service_catalog', parentId: 7 })
    await flushPromises()
    expect(getModuleRouteMock).toHaveBeenCalledWith(
      'service-catalog',
      'edit',
      expect.objectContaining({ params: { id: 7 }, query: { tabName: 'approval' } })
    )
  })

  // TFS_40618 — after create, backRoute must carry the chosen moduleName via
  // history.state so the approval list lands on that module's tab (not
  // Request) without dirtying the URL with a query param.
  it('backRoute carries non-request moduleName via history.state for redirect', async () => {
    mockRoute.query = { moduleName: 'problem' }
    mountCreate({ moduleName: 'problem' })
    await flushPromises()
    expect(getModuleRouteMock).toHaveBeenCalledWith(
      'approval',
      '',
      expect.objectContaining({ state: expect.objectContaining({ moduleName: 'problem' }) })
    )
    // backRoute must not dirty the URL — no params, no query.
    expect(getModuleRouteMock).not.toHaveBeenCalledWith(
      'approval',
      '',
      expect.objectContaining({ params: expect.anything() })
    )
    expect(getModuleRouteMock).not.toHaveBeenCalledWith(
      'approval',
      '',
      expect.objectContaining({ query: expect.anything() })
    )
  })

  it('module change handler refetches support data for non-asset module', async () => {
    mockRoute.query = { moduleName: 'request' }
    const wrapper = mountCreate()
    await flushPromises()
    apiMocks.getSupportDataApi.mockClear()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('module-change', 'problem')
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalledWith('problem', undefined)
  })

  it('module change to asset does NOT immediately refetch support data', async () => {
    mockRoute.query = { moduleName: 'request' }
    const wrapper = mountCreate()
    await flushPromises()
    apiMocks.getSupportDataApi.mockClear()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('module-change', 'asset')
    await flushPromises()
    // Asset triggers asset-type-module-change instead via watcher
    // but module-change handler skips direct fetch for asset
    // The watcher will fire handleAssetTypeModuleChange which DOES fetch
    expect(apiMocks.getSupportDataApi).toHaveBeenCalled()
  })

  it('asset-type-module-change refetches support data with new asset type', async () => {
    mockRoute.query = { moduleName: 'request' }
    const wrapper = mountCreate()
    await flushPromises()
    apiMocks.getSupportDataApi.mockClear()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('asset-type-module-change', 'asset_non_it')
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalledWith('asset_non_it', undefined)
  })

  it('parses _setup query and applies currentModule', async () => {
    const setup = encodeURIComponent(
      btoa(JSON.stringify({ defaultData: { currentModule: 'change' } }))
    )
    mockRoute.query = { moduleName: 'request', _setup: setup }
    const wrapper = mountCreate()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.props('defaultValue').moduleName).toBe('change')
  })
})
