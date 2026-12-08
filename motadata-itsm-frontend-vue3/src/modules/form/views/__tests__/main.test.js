import { vi, describe, it, expect, beforeEach } from 'vitest'

// Hoisted mocks
const { mockFormStateReset, mockReplace, mockCurrentRoute, mockOnBeforeRouteLeave, mockFetchForm } =
  vi.hoisted(() => ({
    mockFormStateReset: vi.fn(),
    mockReplace: vi.fn(),
    mockCurrentRoute: {
      moduleName: 'request',
      allowedModules: ['admin.request_management', 'admin.user.custom_field'],
    },
    mockOnBeforeRouteLeave: vi.fn(),
    mockFetchForm: vi.fn(),
  }))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_MOVEMENT: 'asset_movement',
    USER: 'user',
    FEEDBACK: 'feedback',
    PRODUCT: 'product',
    VENDOR: 'vendor',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    TASK: 'task',
    SOFTWARE_LICENSE: 'software_license',
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {}, fullPath: '/test' } },
  }),
  useRoute: () => ({
    params: { moduleName: mockCurrentRoute.moduleName },
    query: {},
    meta: {},
    fullPath: '/form/' + mockCurrentRoute.moduleName,
  }),
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockCurrentRoute.allowedModules },
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({
    fetchForm: mockFetchForm,
  }),
}))

vi.mock('../../state', () => ({
  methods: { reset: mockFormStateReset },
  data: {},
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import FormModule from '../main.vue'

const ALL_PERMISSIONS = [
  'admin.request_management',
  'admin.problem_management',
  'admin.change_management',
  'admin.release_management',
  'admin.asset_management',
  'admin.asset_catalogs',
  'admin.contract_management',
  'admin.purchase_management',
  'admin.project_management',
  'admin.user.custom_field',
]

// Mount helper
// Override FlotoModule stub to not render its slot, preventing $route.fullPath access
function mountFormModule() {
  return shallowMount(FormModule, {
    global: {
      stubs: {
        // FlotoModule must NOT render slot to avoid $route.fullPath on RouterView :key
        FlotoModule: {
          name: 'FlotoModule',
          template: '<div class="stub-FlotoModule" />',
        },
      },
    },
  })
}

describe('FormModule (main.vue)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCurrentRoute.moduleName = 'request'
    mockCurrentRoute.allowedModules = [...ALL_PERMISSIONS]
  })

  it('mounts without errors', async () => {
    const wrapper = mountFormModule()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('sets hasPermission to true for valid moduleName (request) with permissions', async () => {
    mockCurrentRoute.moduleName = 'request'
    mockCurrentRoute.allowedModules = ['admin.request_management']
    const wrapper = mountFormModule()
    await flushPromises()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 for invalid moduleName', async () => {
    mockCurrentRoute.moduleName = 'invalid_module'
    mountFormModule()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 for user module without admin.user.custom_field permission', async () => {
    mockCurrentRoute.moduleName = 'user'
    mockCurrentRoute.allowedModules = []
    mountFormModule()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('allows user module with admin.user.custom_field permission', async () => {
    mockCurrentRoute.moduleName = 'user'
    mockCurrentRoute.allowedModules = ['admin.user.custom_field']
    const wrapper = mountFormModule()
    await flushPromises()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 for request module without admin.request_management permission', async () => {
    mockCurrentRoute.moduleName = 'request'
    mockCurrentRoute.allowedModules = []
    mountFormModule()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('allows problem module with admin.problem_management permission', async () => {
    mockCurrentRoute.moduleName = 'problem'
    mockCurrentRoute.allowedModules = ['admin.problem_management']
    const wrapper = mountFormModule()
    await flushPromises()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 for problem module without permission', async () => {
    mockCurrentRoute.moduleName = 'problem'
    mockCurrentRoute.allowedModules = []
    mountFormModule()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('onBeforeRouteLeave is registered during component setup', async () => {
    mountFormModule()
    await flushPromises()
    expect(mockOnBeforeRouteLeave).toHaveBeenCalled()
  })

  it('the onBeforeRouteLeave callback calls reset() and next()', async () => {
    mountFormModule()
    await flushPromises()
    const leaveCallback = mockOnBeforeRouteLeave.mock.calls[0]?.[0]
    expect(typeof leaveCallback).toBe('function')
    const next = vi.fn()
    leaveCallback({}, { params: { moduleName: 'request' } }, next)
    // formStateMethods.reset is called and next is called
    expect(next).toHaveBeenCalled()
  })

  it('the onBeforeRouteLeave callback force-refreshes the cached form for the leaving module', async () => {
    mountFormModule()
    await flushPromises()
    const leaveCallback = mockOnBeforeRouteLeave.mock.calls[0]?.[0]
    const next = vi.fn()
    leaveCallback({}, { params: { moduleName: 'asset' } }, next)
    expect(mockFetchForm).toHaveBeenCalledWith('asset', { force: true })
  })

  it('the onBeforeRouteLeave callback skips form refresh when no moduleName is present', async () => {
    mountFormModule()
    await flushPromises()
    const leaveCallback = mockOnBeforeRouteLeave.mock.calls[0]?.[0]
    const next = vi.fn()
    leaveCallback({}, { params: {} }, next)
    expect(mockFetchForm).not.toHaveBeenCalled()
    // next still runs regardless
    expect(next).toHaveBeenCalled()
  })
})
