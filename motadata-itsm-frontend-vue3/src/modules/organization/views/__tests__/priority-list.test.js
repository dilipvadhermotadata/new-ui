import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGetPrioritiesApi = vi.fn().mockResolvedValue([])
const mockUpdatePrioritiesApi = vi.fn().mockResolvedValue([])
const mockUpdatePriorityApi = vi.fn().mockResolvedValue({ id: 1 })
const mockRemovePriorityApi = vi.fn().mockResolvedValue({})

vi.mock('@/state/priority/api', () => ({
  getPrioritiesApi: (...a) => mockGetPrioritiesApi(...a),
  // priority store's fetch action (triggered via fetchPriority({ force: true }))
  fetchPrioritiesApi: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../priority-api', () => ({
  updatePrioritiesApi: (...a) => mockUpdatePrioritiesApi(...a),
  updatePriorityApi: (...a) => mockUpdatePriorityApi(...a),
  removePriorityApi: (...a) => mockRemovePriorityApi(...a),
}))
vi.mock('@components/sortable/hierarchy-explorer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyExplorer' },
}))
vi.mock('../../components/single-item.vue', () => ({
  default: { template: '<div />', name: 'Item' },
}))

import PriorityList from '../priority-list.vue'

function mount() {
  return shallowMount(PriorityList)
}

describe('PriorityList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getPrioritiesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetPrioritiesApi).toHaveBeenCalled()
  })

  it('populates data after API resolves', async () => {
    mockGetPrioritiesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toHaveLength(2)
  })

  it('sets loading to false after data loads', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('bulkUpdateFn calls updatePrioritiesApi', async () => {
    const wrapper = mount()
    await wrapper.vm.bulkUpdateFn([{ id: 1 }])
    expect(mockUpdatePrioritiesApi).toHaveBeenCalledWith([{ id: 1 }])
  })

  it('removeFn calls removePriorityApi', async () => {
    const wrapper = mount()
    await wrapper.vm.removeFn({ id: 3 })
    expect(mockRemovePriorityApi).toHaveBeenCalledWith({ id: 3 })
  })

  it('updateFn calls updatePriorityApi and updates data', async () => {
    mockGetPrioritiesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    mockUpdatePriorityApi.mockResolvedValueOnce({ id: 1, name: 'updated' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.updateFn({ id: 1 }, wrapper.vm.data)
    expect(mockUpdatePriorityApi).toHaveBeenCalledWith({ id: 1 })
    expect(wrapper.vm.data[0]).toEqual({ id: 1, name: 'updated' })
  })

  it('updateFn resets default flag on all items when default=true', async () => {
    mockGetPrioritiesApi.mockResolvedValueOnce([
      { id: 1, default: true },
      { id: 2, default: true },
    ])
    mockUpdatePriorityApi.mockResolvedValueOnce({ id: 1 })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.updateFn({ id: 1, default: true }, wrapper.vm.data)
    // after update, only id=1 should have default=true
    expect(wrapper.vm.data.find((i) => i.id === 2)?.default).toBe(false)
  })
})
