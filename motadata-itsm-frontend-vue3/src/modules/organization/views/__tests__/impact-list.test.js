import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGetImpactsApi = vi.fn().mockResolvedValue([])
const mockUpdateImpactsApi = vi.fn().mockResolvedValue([])
const mockUpdateImpactApi = vi.fn().mockResolvedValue({ id: 1 })
const mockRemoveImpactApi = vi.fn().mockResolvedValue({})

vi.mock('@/state/impact/api', () => ({
  getImpactsApi: (...a) => mockGetImpactsApi(...a),
  // impact store's fetch action (triggered via fetchImpact({ force: true }))
  fetchImpactsApi: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../impact-api', () => ({
  updateImpactsApi: (...a) => mockUpdateImpactsApi(...a),
  updateImpactApi: (...a) => mockUpdateImpactApi(...a),
  removeImpactApi: (...a) => mockRemoveImpactApi(...a),
}))
vi.mock('@components/sortable/hierarchy-explorer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyExplorer' },
}))
vi.mock('../../components/single-item.vue', () => ({
  default: { template: '<div />', name: 'Item' },
}))

import ImpactList from '../impact-list.vue'

function mount() {
  return shallowMount(ImpactList)
}

describe('ImpactList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getImpactsApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetImpactsApi).toHaveBeenCalled()
  })

  it('populates data after API resolves', async () => {
    mockGetImpactsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }, { id: 3 }])
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toHaveLength(3)
  })

  it('sets loading to false after data loads', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('bulkUpdateFn calls updateImpactsApi', async () => {
    const wrapper = mount()
    await wrapper.vm.bulkUpdateFn([{ id: 1 }])
    expect(mockUpdateImpactsApi).toHaveBeenCalledWith([{ id: 1 }])
  })

  it('removeFn calls removeImpactApi', async () => {
    const wrapper = mount()
    await wrapper.vm.removeFn({ id: 5 })
    expect(mockRemoveImpactApi).toHaveBeenCalledWith({ id: 5 })
  })

  it('updateFn updates data list with response', async () => {
    mockGetImpactsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    mockUpdateImpactApi.mockResolvedValueOnce({ id: 2, name: 'new' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.updateFn({ id: 2 }, wrapper.vm.data)
    expect(wrapper.vm.data[1]).toEqual({ id: 2, name: 'new' })
  })
})
