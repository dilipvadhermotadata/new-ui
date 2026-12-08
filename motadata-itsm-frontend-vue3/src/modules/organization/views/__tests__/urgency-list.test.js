import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGetUrgenciesApi = vi.fn().mockResolvedValue([])
const mockUpdateUrgenciesApi = vi.fn().mockResolvedValue([])
const mockUpdateUrgencyApi = vi.fn().mockResolvedValue({ id: 1 })
const mockRemoveUrgencyApi = vi.fn().mockResolvedValue({})

vi.mock('@/state/urgency/api', () => ({
  getUrgenciesApi: (...a) => mockGetUrgenciesApi(...a),
}))
vi.mock('../../urgency-api', () => ({
  updateUrgenciesApi: (...a) => mockUpdateUrgenciesApi(...a),
  updateUrgencyApi: (...a) => mockUpdateUrgencyApi(...a),
  removeUrgencyApi: (...a) => mockRemoveUrgencyApi(...a),
}))
vi.mock('@components/sortable/hierarchy-explorer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyExplorer' },
}))
vi.mock('../../components/single-item.vue', () => ({
  default: { template: '<div />', name: 'Item' },
}))

import UrgencyList from '../urgency-list.vue'

function mount() {
  return shallowMount(UrgencyList)
}

describe('UrgencyList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getUrgenciesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetUrgenciesApi).toHaveBeenCalled()
  })

  it('populates data after API resolves', async () => {
    mockGetUrgenciesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toHaveLength(2)
  })

  it('sets loading to false after data loads', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('bulkUpdateFn calls updateUrgenciesApi', async () => {
    const wrapper = mount()
    await wrapper.vm.bulkUpdateFn([{ id: 1 }])
    expect(mockUpdateUrgenciesApi).toHaveBeenCalledWith([{ id: 1 }])
  })

  it('removeFn calls removeUrgencyApi', async () => {
    const wrapper = mount()
    await wrapper.vm.removeFn({ id: 3 })
    expect(mockRemoveUrgencyApi).toHaveBeenCalledWith({ id: 3 })
  })

  it('updateFn calls updateUrgencyApi', async () => {
    mockGetUrgenciesApi.mockResolvedValueOnce([{ id: 1 }])
    mockUpdateUrgencyApi.mockResolvedValueOnce({ id: 1, name: 'updated' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.updateFn({ id: 1 }, wrapper.vm.data)
    expect(mockUpdateUrgencyApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('updateFn resets default flag when default=true', async () => {
    mockGetUrgenciesApi.mockResolvedValueOnce([
      { id: 1, default: false },
      { id: 2, default: true },
    ])
    mockUpdateUrgencyApi.mockResolvedValueOnce({ id: 1 })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.updateFn({ id: 1, default: true }, wrapper.vm.data)
    expect(wrapper.vm.data.find((i) => i.id === 2)?.default).toBe(false)
  })
})
