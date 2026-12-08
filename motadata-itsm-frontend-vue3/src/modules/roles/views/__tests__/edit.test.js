import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()
const mockGetModuleRoute = vi.fn((module, route, opts) => ({ name: `${module}.${route}`, ...opts }))
const mockFetchPreferences = vi.fn()

// Hoisted so we can mutate route.query and params per test
const { mockRoute, mockUseRoute } = vi.hoisted(() => {
  const mockRoute = { query: {}, params: { id: '42' } }
  return {
    mockRoute,
    mockUseRoute: vi.fn(() => mockRoute),
  }
})

vi.mock('vue-router', () => ({
  useRoute: mockUseRoute,
  useRouter: vi.fn(() => ({ push: mockRouterPush, replace: mockRouterReplace })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: mockGetModuleRoute })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({ fetchPreferences: mockFetchPreferences })),
}))

const { mockGetRoleApi, mockUpdateRoleApi } = vi.hoisted(() => ({
  mockGetRoleApi: vi.fn(),
  mockUpdateRoleApi: vi.fn(),
}))

vi.mock('../../roles-api', () => ({
  getRoleApi: (...args) => mockGetRoleApi(...args),
  updateRoleApi: (...args) => mockUpdateRoleApi(...args),
}))

import EditView from '../edit.vue'

describe('EditRole (edit.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRoute.query = {}
    mockRoute.params = { id: '42' }
    mockGetRoleApi.mockResolvedValue({ id: 42, name: 'Admin', canEdit: true })
  })

  function mountEdit() {
    return shallowMount(EditView, {
      global: {
        stubs: {
          RoleForm: {
            name: 'RoleForm',
            props: ['defaultValue', 'processing', 'disabled'],
            emits: ['submit'],
            template: '<div data-test="role-form" />',
          },
          FlotoContentLoader: {
            props: ['loading', 'skeleton'],
            template: '<div><slot /></div>',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountEdit()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with loading=true and defaultRole as empty object', () => {
    const wrapper = mountEdit()
    expect(wrapper.vm.$.setupState.loading).toBe(true)
    expect(wrapper.vm.$.setupState.defaultRole).toEqual({})
  })

  it('calls getRoleApi with route param id on mount', () => {
    mountEdit()
    expect(mockGetRoleApi).toHaveBeenCalledWith('42')
  })

  it('sets defaultRole and loading=false after getRoleApi resolves', async () => {
    const wrapper = mountEdit()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.defaultRole).toEqual({ id: 42, name: 'Admin', canEdit: true })
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('redirects to 404 when getRoleApi rejects', async () => {
    mockGetRoleApi.mockRejectedValueOnce(new Error('not found'))
    mountEdit()
    await vi.dynamicImportSettled()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('has processing=false initially', () => {
    const wrapper = mountEdit()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('calls updateRoleApi with role data on handleSave', async () => {
    mockUpdateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42, name: 'Updated' })
    await flushPromises()
    expect(mockUpdateRoleApi).toHaveBeenCalledWith({ id: 42, name: 'Updated' })
  })

  it('sets processing during save and false after', async () => {
    mockUpdateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42, name: 'Role' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('calls fetchPreferences after successful update', async () => {
    mockUpdateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42, name: 'Role' })
    await flushPromises()
    expect(mockFetchPreferences).toHaveBeenCalledTimes(1)
  })

  it('navigates to roles list after update (no moduleName)', async () => {
    mockRoute.query = {}
    mockUpdateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42 })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('roles', '', {})
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('navigates with moduleName query when route has moduleName', async () => {
    mockRoute.query = { moduleName: 'project' }
    mockUpdateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42 })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('roles', '', {
      query: { moduleName: 'project' },
    })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('resets processing to false even on updateRoleApi failure', async () => {
    mockUpdateRoleApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mountEdit()
    wrapper.vm.$.setupState.handleSave({ id: 42 })
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
