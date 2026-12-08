import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()
const mockGetModuleRoute = vi.fn((module, route, opts) => ({ name: `${module}.${route}`, ...opts }))

// Hoisted so we can mutate route.query per test
const { mockRoute, mockUseRoute } = vi.hoisted(() => {
  const mockRoute = { query: {}, params: {} }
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

// Interpolate params so clone-name assertions verify the source name flows in
// (create.vue builds the copy name via t('copy_of_name', { name })).
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params && params.name ? `${k}:${params.name}` : k),
    tc: (k) => k,
  }),
}))

const { mockCreateRoleApi } = vi.hoisted(() => ({
  mockCreateRoleApi: vi.fn(),
}))

vi.mock('../../roles-api', () => ({
  createRoleApi: (...args) => mockCreateRoleApi(...args),
}))

import CreateView from '../create.vue'

describe('CreateRole (create.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRoute.query = {}
    window.history.replaceState({}, '')
  })

  function mountCreate() {
    return shallowMount(CreateView, {
      global: {
        stubs: {
          RoleForm: {
            name: 'RoleForm',
            props: ['defaultValue', 'processing'],
            emits: ['submit'],
            template: '<div data-test="role-form" />',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCreate()
    expect(wrapper.exists()).toBe(true)
  })

  it('has processing set to false initially', () => {
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('has defaultRole with empty permissions array', () => {
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultRole).toEqual({ permissions: [] })
  })

  it('calls createRoleApi with role data on handleSave', async () => {
    mockCreateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'Test Role', permissions: [] })
    await flushPromises()
    expect(mockCreateRoleApi).toHaveBeenCalledWith({ name: 'Test Role', permissions: [] })
  })

  it('sets processing to true during save and false after', async () => {
    mockCreateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'Role' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('navigates to roles list after successful save (no moduleName)', async () => {
    mockRoute.query = {}
    mockCreateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'Role' })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('roles', '', {})
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('navigates with moduleName query when route has moduleName', async () => {
    mockRoute.query = { moduleName: 'project' }
    mockCreateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'Role' })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('roles', '', {
      query: { moduleName: 'project' },
    })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('resets processing to false even when createRoleApi rejects', async () => {
    mockCreateRoleApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'Role' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('is blank create when there is no cloningRole in history state', () => {
    window.history.replaceState({}, '')
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultRole).toEqual({ permissions: [] })
  })
})

describe('CreateRole (create.vue) — clone/duplicate prefill (from history state)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRoute.query = {}
    window.history.replaceState({}, '')
  })

  function mountCreate() {
    return shallowMount(CreateView, {
      global: {
        stubs: {
          RoleForm: {
            name: 'RoleForm',
            props: ['defaultValue', 'processing'],
            emits: ['submit'],
            template: '<div data-test="role-form" />',
          },
        },
      },
    })
  }

  // role.permissions is a flat array of permission KEY STRINGS — permissions.vue
  // tests membership with `modelValue.indexOf(item.permissionKey)`.
  const sourceRole = {
    id: 7,
    name: 'Support Agent',
    description: 'Handles tickets',
    roleType: 'oob',
    users: [11, 12],
    permissions: ['can_manage_endpoints', 'deployment_can_manage_computers'],
    canEdit: false,
    isDefault: true,
  }

  function seedCloningRole(role) {
    window.history.replaceState({ cloningRole: role }, '')
  }

  it('builds a prefilled defaultRole from state: id undefined, Copy of name, permissions carried, isDefault false, users empty', () => {
    seedCloningRole({ ...sourceRole })
    const wrapper = mountCreate()
    const dr = wrapper.vm.$.setupState.defaultRole
    expect(dr.id).toBeUndefined()
    expect(dr.name).toBe('copy_of_name:Support Agent')
    expect(dr.description).toBe('Handles tickets')
    expect(dr.permissions).toEqual(sourceRole.permissions)
    expect(dr.isDefault).toBe(false)
    expect(dr.users).toEqual([])
  })

  it('creates (not updates) when saving a cloned role — id stays undefined', async () => {
    seedCloningRole({ ...sourceRole })
    mockCreateRoleApi.mockResolvedValueOnce({})
    const wrapper = mountCreate()
    const dr = wrapper.vm.$.setupState.defaultRole
    wrapper.vm.$.setupState.handleSave({ ...dr })
    await flushPromises()
    expect(mockCreateRoleApi).toHaveBeenCalledTimes(1)
    expect(mockCreateRoleApi.mock.calls[0][0].id).toBeUndefined()
  })

  it('clones a predefined/system role into an editable custom role (Edge3)', () => {
    // canEdit:false + isDefault:true source → clone must reset isDefault, keep permissions.
    seedCloningRole({ ...sourceRole, canEdit: false, isDefault: true })
    const wrapper = mountCreate()
    const dr = wrapper.vm.$.setupState.defaultRole
    expect(dr.isDefault).toBe(false)
    expect(dr.permissions).toEqual(sourceRole.permissions)
  })

  it('falls back to empty permissions when the row carries none', () => {
    // Permissions is the first tab and its model-value is a required Array, so
    // undefined would crash the form rather than render an empty selection.
    const withoutPermissions = { ...sourceRole }
    delete withoutPermissions.permissions
    seedCloningRole(withoutPermissions)
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultRole.permissions).toEqual([])
  })
})
