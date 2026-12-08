import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGroupType = { value: 'technician' }
const mockRouterPush = vi.fn()
const mockRefreshUser = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { groupType: mockGroupType.value } }),
  useRouter: () => ({ push: mockRouterPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: `admin.${module}.${route}`,
      params: args?.params || {},
    })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthMethods: () => ({ refreshUser: mockRefreshUser }),
}))

const mockCreateGroupApi = vi.fn().mockResolvedValue({ id: 1 })
vi.mock('../../user-groups-api', () => ({
  createGroupApi: (...args) => mockCreateGroupApi(...args),
}))

vi.mock('../../components/user-group-form.vue', () => ({
  default: {
    name: 'UserGroupForm',
    template: '<div class="stub-UserGroupForm" />',
    props: ['defaultValue', 'type', 'processing'],
    emits: ['submit'],
  },
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGroupType.value = 'technician'
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders UserGroupForm component', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.findComponent({ name: 'UserGroupForm' }).exists()).toBe(true)
  })

  it('passes groupType from route to UserGroupForm', () => {
    mockGroupType.value = 'technician'
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'UserGroupForm' })
    expect(form.props('type')).toBe('technician')
  })

  // ── defaultGroup ───────────────────────────────────────────
  it('defaultGroup is empty object for technician groupType', () => {
    mockGroupType.value = 'technician'
    const wrapper = shallowMount(CreateView)
    const defaultGroup = wrapper.vm.$.setupState.defaultGroup
    expect(defaultGroup).not.toHaveProperty('qualifications')
  })

  it('defaultGroup includes qualifications for requester groupType', () => {
    mockGroupType.value = 'requester'
    const wrapper = shallowMount(CreateView)
    const defaultGroup = wrapper.vm.$.setupState.defaultGroup
    expect(defaultGroup).toHaveProperty('qualifications')
    expect(defaultGroup.qualifications).toEqual({ operators: [], groups: [] })
  })

  // ── handleSubmit ───────────────────────────────────────────
  it('handleSubmit calls createGroupApi with groupType and submitted data', async () => {
    mockGroupType.value = 'technician'
    const wrapper = shallowMount(CreateView)
    await wrapper.vm.$.setupState.handleSubmit({ name: 'New Group', users: [] })
    expect(mockCreateGroupApi).toHaveBeenCalledWith(
      'technician',
      { name: 'New Group', users: [] }
    )
  })

  it('handleSubmit sets processing to true while the API call is pending', async () => {
    let resolveFn
    mockCreateGroupApi.mockReturnValueOnce(
      new Promise((resolve) => { resolveFn = resolve })
    )
    const wrapper = shallowMount(CreateView)
    wrapper.vm.$.setupState.handleSubmit({ name: 'G' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolveFn({ id: 99 })
  })

  it('handleSubmit navigates to list route after success', async () => {
    mockGroupType.value = 'technician'
    const wrapper = shallowMount(CreateView)
    await wrapper.vm.$.setupState.handleSubmit({ name: 'New Group' })
    expect(mockRouterPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: expect.stringContaining('user-groups') })
    )
  })

  it('handleSubmit calls refreshUser after API success', async () => {
    const wrapper = shallowMount(CreateView)
    await wrapper.vm.$.setupState.handleSubmit({ name: 'New Group' })
    expect(mockRefreshUser).toHaveBeenCalledOnce()
  })

  it('handleSubmit clears processing to false after completion', async () => {
    const wrapper = shallowMount(CreateView)
    wrapper.vm.$.setupState.handleSubmit({ name: 'New Group' })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })
})
