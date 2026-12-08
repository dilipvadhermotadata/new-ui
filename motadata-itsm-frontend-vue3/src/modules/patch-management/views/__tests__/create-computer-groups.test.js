/**
 * @testType Component
 * @covers src/modules/patch-management/views/create-computer-groups.vue
 * @description Tests the CreateComputerGroups form view for both create and edit modes, including
 * form initialization, fetching group details, and save/update API calls.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

let mockRouteParams = {}
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: mockRouteParams }),
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, opts) => (opts ? `${key}_${JSON.stringify(opts)}` : key),
    tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    // Mirror the real helper: spread routeArgs (query/params) into the location.
    getModuleRoute: (mod, route, args = {}) => ({ name: `${mod}-${route}`, ...args }),
  }),
}))
vi.mock('@/utils/table', () => ({
  calculateTableHeight: (len) => len * 40 + 100,
}))
vi.mock('@/components/computer-selection-component/computer-selection-component.vue', () => ({
  default: {
    name: 'ComputerSelectionComponent',
    template: '<div />',
    props: ['modelValue', 'fetchFn', 'fetchSelectedItemFn', 'scrollable', 'itemLabel'],
  },
}))
vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerForComputerGroupApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('../../patch-management-api', () => ({
  createComputerGroupApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateComputerGroupsApi: vi.fn().mockResolvedValue({ id: 1 }),
  getComputerGroupDetailApi: vi
    .fn()
    .mockResolvedValue({ name: 'Group1', description: 'test', endPointIds: [1, 2] }),
}))

import CreateComputerGroups from '../create-computer-groups.vue'
import {
  createComputerGroupApi,
  updateComputerGroupsApi,
  getComputerGroupDetailApi,
} from '../../patch-management-api'
import { searchComputerForComputerGroupApi } from '@/modules/computer/computer-api'

describe('CreateComputerGroups View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRouteParams = {}
  })

  it('renders without errors in create mode', () => {
    expect(shallowMount(CreateComputerGroups).exists()).toBe(true)
  })

  it('initializes empty form data in create mode', () => {
    const wrapper = shallowMount(CreateComputerGroups)
    expect(wrapper.vm.formData.name).toBe('')
    expect(wrapper.vm.formData.description).toBe('')
    expect(wrapper.vm.formData.endPointIds).toEqual([])
  })

  it('shouldRender is true in create mode (no id)', () => {
    const wrapper = shallowMount(CreateComputerGroups)
    expect(wrapper.vm.shouldRender).toBe(true)
  })

  it('fetches group detail in edit mode', async () => {
    mockRouteParams = { id: 5 }
    const wrapper = shallowMount(CreateComputerGroups)
    await flushPromises()
    expect(getComputerGroupDetailApi).toHaveBeenCalledWith(5)
    expect(wrapper.vm.formData.name).toBe('Group1')
    expect(wrapper.vm.shouldRender).toBe(true)
  })

  it('computerTableHeight computes based on endPointIds length', () => {
    const wrapper = shallowMount(CreateComputerGroups)
    wrapper.vm.formData.endPointIds = [1, 2, 3]
    expect(wrapper.vm.computerTableHeight).toBe(3 * 40 + 100)
  })

  it('fetchComputesForComputerGroup delegates to search API', async () => {
    const wrapper = shallowMount(CreateComputerGroups)
    await wrapper.vm.fetchComputesForComputerGroup({}, {}, 10, 0)
    expect(searchComputerForComputerGroupApi).toHaveBeenCalledWith({}, {}, 10, 0)
  })

  it('handleSubmit calls create API when no id', async () => {
    const wrapper = shallowMount(CreateComputerGroups)
    wrapper.vm.formData.name = 'NewGroup'
    await wrapper.vm.handleSubmit()
    expect(createComputerGroupApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'NewGroup' })
    )
  })

  it('handleSubmit calls update API when id exists', async () => {
    mockRouteParams = { id: 5 }
    const wrapper = shallowMount(CreateComputerGroups)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    expect(updateComputerGroupsApi).toHaveBeenCalled()
  })

  // Bug 43153-followup: after save, return to the Endpoint Group tab, not the
  // default Deployment Policy tab — the redirect must carry ?tab=computer_groups.
  it('redirects to deployment-management on the computer_groups tab after create', async () => {
    const wrapper = shallowMount(CreateComputerGroups)
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'patch-management-deployment-management',
        query: { tab: 'computer_groups' },
      })
    )
  })

  it('redirects to the computer_groups tab after update too', async () => {
    mockRouteParams = { id: 5 }
    const wrapper = shallowMount(CreateComputerGroups)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith(
      expect.objectContaining({ query: { tab: 'computer_groups' } })
    )
  })

  it('back-link (and redirect) target the computer_groups tab', () => {
    const wrapper = shallowMount(CreateComputerGroups)
    // Single source bound to both FlotoPageHeader :back-link and the post-save replace.
    expect(wrapper.vm.deploymentManagementRoute).toEqual(
      expect.objectContaining({
        name: 'patch-management-deployment-management',
        query: { tab: 'computer_groups' },
      })
    )
  })

  // Computer→Endpoint rename: the label moved from a composed
  // `${tc('managed')} ${tc('computer', 2)}` to the single managed_endpoint key.
  describe('endpoint terminology', () => {
    it('labels the selection field with the managed_endpoint key', () => {
      const wrapper = shallowMount(CreateComputerGroups)
      const labels = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((i) => i.attributes('label'))
      expect(labels).toContain('managed_endpoint')
      // Old code composed the label as `${tc('managed')} ${tc('computer', 2)}`.
      expect(labels).not.toContain('managed computer')
    })

    it('passes item-label="endpoint" to ComputerSelectionComponent', () => {
      const wrapper = shallowMount(CreateComputerGroups)
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      expect(selection.exists()).toBe(true)
      expect(selection.props('itemLabel')).toBe('endpoint')
    })
  })
})
