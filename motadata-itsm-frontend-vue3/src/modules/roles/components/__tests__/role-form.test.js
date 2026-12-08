import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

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
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((module, route, opts) => ({ name: `${module}.${route}`, ...opts })),
  })),
}))

vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))

const { mockGetUsersApi } = vi.hoisted(() => ({
  mockGetUsersApi: vi.fn(),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type) => ({
    field,
    op,
    value,
    type,
  })),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, transformed: true })),
}))

vi.mock('../permissions.vue', () => ({
  default: { name: 'Permissions', template: '<div />' },
}))

vi.mock('../add-users.vue', () => ({
  default: { name: 'AddUsers', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/user-list.vue', () => ({
  default: { name: 'UserList', template: '<div />' },
}))

import RoleForm from '../role-form.vue'

describe('RoleForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockGetUsersApi.mockResolvedValue({ items: [], total: 0 })
  })

  function mountRoleForm(props = {}) {
    return shallowMount(RoleForm, {
      props: {
        defaultValue: { permissions: [], name: '' },
        processing: false,
        disabled: false,
        ...props,
      },
      global: {
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          FlotoForm: {
            emits: ['submit'],
            template:
              '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          },
          FlotoPageHeader: {
            props: ['title', 'backLink', 'useDivider'],
            template: '<div><slot name="after-title" /></div>',
          },
          FlotoFormItem: {
            props: ['modelValue', 'label', 'disabled', 'rules', 'type'],
            emits: ['update:modelValue'],
            template: '<div><slot /></div>',
          },
          MButton: {
            props: ['type', 'loading'],
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoLink: { template: '<a><slot /></a>' },
          MDivider: { template: '<hr />' },
          MTab: {
            props: ['value'],
            emits: ['change'],
            template: '<div><slot /></div>',
          },
          MTabPane: {
            props: ['tab'],
            template: '<div><slot /></div>',
          },
          Permissions: {
            name: 'Permissions',
            props: ['modelValue', 'disabled'],
            emits: ['add', 'remove'],
            template: '<div data-test="permissions" />',
          },
          AddUsers: {
            name: 'AddUsers',
            props: ['excludeIds', 'cxoUsers'],
            emits: ['submit'],
            template: '<div data-test="add-users" />',
          },
          UserList: {
            name: 'UserList',
            props: ['fetchFn', 'deleteFn', 'searchable', 'type', 'hasActions'],
            template: '<div data-test="user-list" />',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountRoleForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes role from defaultValue prop', () => {
    const wrapper = mountRoleForm({
      defaultValue: { id: 1, name: 'Admin', permissions: ['perm1'] },
    })
    expect(wrapper.vm.$.setupState.role.name).toBe('Admin')
    expect(wrapper.vm.$.setupState.role.permissions).toEqual(['perm1'])
  })

  it('currentTab starts as permissions', () => {
    const wrapper = mountRoleForm()
    expect(wrapper.vm.$.setupState.currentTab).toBe('permissions')
  })

  it('cxoUsers starts as empty array', () => {
    const wrapper = mountRoleForm()
    expect(wrapper.vm.$.setupState.cxoUsers).toEqual([])
  })

  it('calls getUsersApi to fetch CXO users on mount', () => {
    mountRoleForm()
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
  })

  it('populates cxoUsers after API resolves', async () => {
    mockGetUsersApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'CXO User' }],
      total: 1,
    })
    const wrapper = mountRoleForm()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.cxoUsers).toHaveLength(1)
    expect(wrapper.vm.$.setupState.cxoUsers[0].transformed).toBe(true)
  })

  it('isModuleRoles is falsy when no moduleName in route', () => {
    mockRoute.query = {}
    const wrapper = mountRoleForm()
    expect(wrapper.vm.$.setupState.isModuleRoles).toBeFalsy()
  })

  it('isModuleRoles is true when moduleName=project in route', () => {
    mockRoute.query = { moduleName: 'project' }
    const wrapper = mountRoleForm()
    expect(wrapper.vm.$.setupState.isModuleRoles).toBe(true)
  })

  it('isModuleRoles is falsy for non-project moduleName', () => {
    mockRoute.query = { moduleName: 'incident' }
    const wrapper = mountRoleForm()
    expect(wrapper.vm.$.setupState.isModuleRoles).toBeFalsy()
  })

  it('handleAddPermission adds permission to role.permissions', () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: ['perm1'] } })
    wrapper.vm.$.setupState.handleAddPermission('perm2')
    expect(wrapper.vm.$.setupState.role.permissions).toEqual(['perm1', 'perm2'])
  })

  it('handleRemovePermission replaces permissions array', () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: ['perm1', 'perm2'] } })
    wrapper.vm.$.setupState.handleRemovePermission(['perm1'])
    expect(wrapper.vm.$.setupState.role.permissions).toEqual(['perm1'])
  })

  it('handleSubmit emits submit with role data (no moduleName)', () => {
    mockRoute.query = {}
    const wrapper = mountRoleForm({
      defaultValue: { id: 1, name: 'Admin', permissions: ['perm1'] },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    const emittedRole = wrapper.emitted('submit')[0][0]
    expect(emittedRole.name).toBe('Admin')
    expect(emittedRole.permissions).toEqual(['perm1'])
  })

  it('handleSubmit does not include moduleName when route has no moduleName', () => {
    mockRoute.query = {}
    const wrapper = mountRoleForm({
      defaultValue: { id: 1, name: 'Admin', permissions: [] },
    })
    wrapper.vm.$.setupState.handleSubmit()
    const emittedRole = wrapper.emitted('submit')[0][0]
    expect(emittedRole.moduleName).toBeUndefined()
  })

  it('handleSubmit includes moduleName when route has moduleName', () => {
    mockRoute.query = { moduleName: 'project' }
    const wrapper = mountRoleForm({
      defaultValue: { id: 1, name: 'Admin', permissions: [] },
    })
    wrapper.vm.$.setupState.handleSubmit()
    const emittedRole = wrapper.emitted('submit')[0][0]
    expect(emittedRole.moduleName).toBe('project')
  })

  it('handleAddUsers adds users to role.users', () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: [], users: [1, 2] } })
    wrapper.vm.$.setupState.handleAddUsers([3, 4])
    expect(wrapper.vm.$.setupState.role.users).toEqual([1, 2, 3, 4])
  })

  it('handleAddUsers creates users array when role.users is undefined', () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: [] } })
    wrapper.vm.$.setupState.handleAddUsers([5, 6])
    expect(wrapper.vm.$.setupState.role.users).toEqual([5, 6])
  })

  it('deleteUser removes user from role.users', async () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: [], users: [1, 2, 3] } })
    await wrapper.vm.$.setupState.deleteUser('technician', 2)
    expect(wrapper.vm.$.setupState.role.users).toEqual([1, 3])
  })

  it('deleteUser returns resolved promise with updated role', async () => {
    const wrapper = mountRoleForm({ defaultValue: { permissions: [], users: [1, 2] } })
    const result = await wrapper.vm.$.setupState.deleteUser('technician', 1)
    expect(result.users).toEqual([2])
  })

  it('fetchUsers calls getUsersApi with role.users qualification', async () => {
    mockGetUsersApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountRoleForm({ defaultValue: { permissions: [], users: [10, 20] } })
    const searchCriterias = { quals: [] }
    await wrapper.vm.$.setupState.fetchUsers('technician', searchCriterias, 25, 0)
    // fetchUsers calls getUsersApi — the CXO call uses onlyCxoUser, fetchUsers uses cxoUser
    const fetchCall = mockGetUsersApi.mock.calls.find((c) => c[1] && c[1].cxoUser === true)
    expect(fetchCall).toBeDefined()
  })

  it('accepts disabled prop and passes it down', () => {
    const wrapper = mountRoleForm({ disabled: true, defaultValue: { permissions: [] } })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('accepts processing prop', () => {
    const wrapper = mountRoleForm({ processing: true, defaultValue: { permissions: [] } })
    expect(wrapper.props('processing')).toBe(true)
  })
})
