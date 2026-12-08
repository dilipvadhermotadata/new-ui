import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockRoute = vi.hoisted(() => ({
  params: { moduleName: 'request', id: '50' },
  query: {},
}))

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))

const getModuleRouteMock = vi.hoisted(() => vi.fn((m, r) => ({ name: `${m}.${r || ''}` })))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: getModuleRouteMock }),
}))

const apiMocks = vi.hoisted(() => ({
  getSupportDataApi: vi.fn().mockResolvedValue({ qualifications: [], actions: [] }),
  getApprovalWorkflowApi: vi.fn().mockResolvedValue({
    id: 50,
    name: 'Existing',
    moduleName: 'request',
    qualifications: { groups: [], operators: [] },
    actions: [],
  }),
  updateApprovalWorkflowApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../approval-api', () => apiMocks)

vi.mock('../../components/approval-form.vue', () => ({
  default: {
    name: 'ApprovalForm',
    props: ['defaultValue', 'backRoute', 'supportData', 'processing'],
    emits: ['save'],
    template:
      '<div class="stub-ApprovalForm" :data-id="defaultValue.id" :data-module-name="defaultValue.moduleName"></div>',
  },
}))

import Edit from '../../views/edit.vue'

const mountEdit = () =>
  mount(Edit, {
    global: {
      stubs: {
        FlotoContentLoader: {
          props: ['loading'],
          template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
        },
      },
    },
  })

describe('approval edit view (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { moduleName: 'request', id: '50' }
    apiMocks.getApprovalWorkflowApi.mockResolvedValue({
      id: 50,
      name: 'Existing',
      moduleName: 'request',
      qualifications: { groups: [], operators: [] },
      actions: [],
    })
    apiMocks.getSupportDataApi.mockResolvedValue({ qualifications: [], actions: [] })
  })

  it('fetches workflow on mount using route params', async () => {
    mountEdit()
    await flushPromises()
    expect(apiMocks.getApprovalWorkflowApi).toHaveBeenCalledWith('request', '50')
  })

  it('passes fetched workflow to ApprovalForm as defaultValue', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue').id).toBe(50)
  })

  it('does NOT render ApprovalForm before workflow loads', () => {
    apiMocks.getApprovalWorkflowApi.mockReturnValueOnce(new Promise(() => {}))
    const wrapper = mountEdit()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    expect(form.exists()).toBe(false)
  })

  it('redirects to 404 when workflow fetch fails', async () => {
    apiMocks.getApprovalWorkflowApi.mockRejectedValueOnce(new Error('not found'))
    mountEdit()
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('fetches support data after successful workflow fetch', async () => {
    mountEdit()
    await flushPromises()
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalled()
  })

  it('uses assetTypeModuleName for support fetch when present', async () => {
    apiMocks.getApprovalWorkflowApi.mockResolvedValueOnce({
      id: 50,
      moduleName: 'asset',
      assetTypeModuleName: 'asset_hardware',
      qualifications: { groups: [], operators: [] },
      actions: [],
    })
    mountEdit()
    await flushPromises()
    await flushPromises()
    expect(apiMocks.getSupportDataApi).toHaveBeenCalledWith('asset_hardware', undefined)
  })

  it('save emits → PATCH and navigate on success', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('save', { id: 50, moduleName: 'request', name: 'Updated' })
    await flushPromises()
    expect(apiMocks.updateApprovalWorkflowApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ id: 50, name: 'Updated' })
    )
    expect(mockRouter.push).toHaveBeenCalled()
  })

  it('save failure does not navigate', async () => {
    apiMocks.updateApprovalWorkflowApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountEdit()
    await flushPromises()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ApprovalForm' })
    await form.vm.$emit('save', { id: 50, moduleName: 'request' })
    await flushPromises()
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it('backRoute targets service-catalog when workflow moduleName is service_catalog', async () => {
    apiMocks.getApprovalWorkflowApi.mockResolvedValueOnce({
      id: 99,
      moduleName: 'service_catalog',
      parentId: 7,
      qualifications: { groups: [], operators: [] },
      actions: [],
    })
    mountEdit()
    await flushPromises()
    await flushPromises()
    expect(getModuleRouteMock).toHaveBeenCalledWith(
      'service-catalog',
      'edit',
      expect.objectContaining({ params: { id: 7 }, query: { tabName: 'approval' } })
    )
  })

  it('backRoute targets approval list with history.state for non-service-catalog modules', async () => {
    mountEdit()
    await flushPromises()
    await flushPromises()
    expect(getModuleRouteMock).toHaveBeenCalledWith(
      'approval',
      '',
      expect.objectContaining({ state: expect.objectContaining({ moduleName: 'request' }) })
    )
  })

  // TFS_40618 — backRoute must carry the workflow's own moduleName via
  // history.state so the approval list lands on the correct module tab (not
  // Request) without dirtying the URL with a query param.
  it('backRoute carries non-request moduleName via history.state for redirect', async () => {
    apiMocks.getApprovalWorkflowApi.mockResolvedValueOnce({
      id: 77,
      moduleName: 'change',
      qualifications: { groups: [], operators: [] },
      actions: [],
    })
    mockRoute.params = { moduleName: 'change', id: '77' }
    mountEdit()
    await flushPromises()
    await flushPromises()
    expect(getModuleRouteMock).toHaveBeenCalledWith(
      'approval',
      '',
      expect.objectContaining({ state: expect.objectContaining({ moduleName: 'change' }) })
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
})
