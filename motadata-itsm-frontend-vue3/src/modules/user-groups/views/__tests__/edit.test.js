import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteParams = { groupType: 'technician', id: '5' }
const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: mockRouteParams }),
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: `admin.${module}.${route}`,
      params: args?.params || {},
    })),
  }),
}))

const mockGetGroupApi = vi.fn()
const mockUpdateGroupApi = vi.fn().mockResolvedValue({ id: 5 })
const mockFetchRequesterGroups = vi.fn()
const mockFetchTechnicianGroups = vi.fn()

vi.mock('../../user-groups-api', () => ({
  getGroupApi: (...args) => mockGetGroupApi(...args),
  updateGroupApi: (...args) => mockUpdateGroupApi(...args),
}))

vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    fetchRequesterGroups: mockFetchRequesterGroups,
    fetchTechnicianGroups: mockFetchTechnicianGroups,
  }),
}))

vi.mock('../../components/user-group-form.vue', () => ({
  default: {
    name: 'UserGroupForm',
    template: '<div class="stub-UserGroupForm" />',
    props: ['defaultValue', 'type', 'processing'],
    emits: ['submit'],
  },
}))

import EditView from '../edit.vue'

describe('views/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteParams.groupType = 'technician'
    mockRouteParams.id = '5'
    mockGetGroupApi.mockResolvedValue({ id: 5, name: 'Loaded Group', users: [] })
  })

  it('renders FlotoContentLoader wrapper', () => {
    const wrapper = shallowMount(EditView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  it('calls getGroupApi with groupType and id from route on mount', () => {
    shallowMount(EditView)
    expect(mockGetGroupApi).toHaveBeenCalledWith('technician', '5')
  })

  it('populates defaultGroup after getGroupApi resolves', async () => {
    mockGetGroupApi.mockResolvedValueOnce({ id: 5, name: 'Loaded Group', users: [] })
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultGroup.id !== undefined)
    expect(wrapper.vm.$.setupState.defaultGroup.id).toBe(5)
    expect(wrapper.vm.$.setupState.defaultGroup.name).toBe('Loaded Group')
  })

  it('sets loading to false after getGroupApi resolves', async () => {
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.loading === false)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('redirects to 404 when getGroupApi rejects', async () => {
    mockGetGroupApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(EditView)
    await vi.waitFor(() => mockRouterReplace.mock.calls.length > 0)
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleSubmit calls updateGroupApi with groupType and group data', async () => {
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultGroup.id !== undefined)
    await wrapper.vm.$.setupState.handleSubmit({ id: 5, name: 'Updated' })
    expect(mockUpdateGroupApi).toHaveBeenCalledWith('technician', { id: 5, name: 'Updated' })
  })

  it('handleSubmit refreshes technician groups and navigates to list route', async () => {
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultGroup.id !== undefined)
    await wrapper.vm.$.setupState.handleSubmit({ id: 5, name: 'Updated' })
    expect(mockFetchTechnicianGroups).toHaveBeenCalledWith({ force: true })
    expect(mockRouterPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: expect.stringContaining('user-groups') })
    )
  })

  it('handleSubmit clears processing to false after completion', async () => {
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultGroup.id !== undefined)
    wrapper.vm.$.setupState.handleSubmit({ id: 5, name: 'Updated' })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })
})
