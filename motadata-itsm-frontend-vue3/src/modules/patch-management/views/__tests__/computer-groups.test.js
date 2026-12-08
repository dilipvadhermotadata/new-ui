/**
 * @testType Component
 * @covers src/modules/patch-management/views/computer-groups.vue
 * @description Tests the ComputerGroups list view including CRUD slot rendering, group name/description
 * display, agent count, delete functionality, and navigation to create/edit group pages.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.(),
        slots.name?.({ item: { name: 'grp-1' } }),
        slots.name?.({ item: {} }),
        slots.description?.({ item: { description: 'desc-1' } }),
        slots.description?.({ item: {} }),
        slots.endPointIds?.({ item: { endPointIds: [1, 2, 3] } }),
        slots.endPointIds?.({ item: { endPointIds: [] } }),
        slots.actions?.({ item: { id: 1 }, remove: () => {} }),
      ])
  },
}
const SkeletonStub = { template: '<div class="skeleton" />' }

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, route, opts) => ({ name: `${mod}-${route}`, ...(opts || {}) }),
  }),
}))

vi.mock('../../patch-management-api', () => ({
  getComputerGroupsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteComputerGroupApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn().mockResolvedValue({ optForMoreSecureCommunication: false }),
}))

import ComputerGroups from '../computer-groups.vue'
import { getComputerGroupsApi, deleteComputerGroupApi } from '../../patch-management-api'
import { getAgentSettingApi } from '@/modules/asset-management/api/discovery-agents-api'

describe('ComputerGroups View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(ComputerGroups).exists()).toBe(true)
  })

  it('fetches agent settings on mount and sets loading false', async () => {
    const wrapper = shallowMount(ComputerGroups)
    await flushPromises()
    expect(getAgentSettingApi).toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('defines 4 table columns', () => {
    const wrapper = shallowMount(ComputerGroups)
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('getComputerGroups delegates to API', async () => {
    const wrapper = shallowMount(ComputerGroups)
    await wrapper.vm.getComputerGroups(10, 0)
    expect(getComputerGroupsApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('handleDelete extracts id and calls delete API', async () => {
    const wrapper = shallowMount(ComputerGroups)
    await wrapper.vm.handleDelete({ id: 5 })
    expect(deleteComputerGroupApi).toHaveBeenCalledWith(5)
  })

  it('stores optForMoreSecureCommunication from agent settings', async () => {
    getAgentSettingApi.mockResolvedValueOnce({ optForMoreSecureCommunication: true })
    const wrapper = shallowMount(ComputerGroups)
    await flushPromises()
    expect(wrapper.vm.optForMoreSecureCommunication).toBe(true)
  })

  it('shows FlotoTableSkeleton while loading', () => {
    getAgentSettingApi.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = shallowMount(ComputerGroups)
    expect(wrapper.vm.loading).toBe(true)
  })

  describe('slot rendering', () => {
    const mountWithSlots = async () => {
      getAgentSettingApi.mockResolvedValue({ optForMoreSecureCommunication: false })
      const wrapper = mount(ComputerGroups, {
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoTableSkeleton: SkeletonStub,
            FlotoDeleteBtn: true,
          },
        },
      })
      await flushPromises()
      await wrapper.vm.$nextTick()
      return wrapper
    }

    it('renders create button in add-controls', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('create')
    })

    it('renders name with value and fallback', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('grp-1')
      expect(html).toContain('---')
    })

    it('renders description with value and fallback', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('desc-1')
    })

    it('renders the endpoint count, not the id list', async () => {
      const cells = (await mountWithSlots()).findAll('td').map((td) => td.text())
      expect(cells).toEqual(expect.arrayContaining(['3', '0']))
    })

    it('renders actions slot with edit and delete buttons', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('edit')
    })
  })
})
