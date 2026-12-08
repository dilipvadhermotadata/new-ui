import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {}, meta: { moduleName: 'patch' } })),
}))
vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

const mockSearchComputerBasedOnPatchApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockSearchComputerApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateComputerApi = vi.fn().mockResolvedValue({})
const mockManualpatchDeleteApi = vi.fn().mockResolvedValue({})

vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerBasedOnPatchApi: (...args) => mockSearchComputerBasedOnPatchApi(...args),
  searchComputerApi: (...args) => mockSearchComputerApi(...args),
}))
vi.mock('@/modules/patch/patch-api', () => ({
  createComputerApi: (...args) => mockCreateComputerApi(...args),
  manualpatchDeleteApi: (...args) => mockManualpatchDeleteApi(...args),
}))
vi.mock('@components/item-selection-list/missing-computer-drawer.vue', () => ({
  default: { name: 'MissingComputerDrawer', template: '<div />' },
}))

import ComputerTab from '../endpoint-tab.vue'

describe('ComputerTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) =>
    shallowMount(ComputerTab, {
      props: { resourceId: 1, resource: { source: 'manual' }, ...props },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('default currentTab is missing', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentTab).toBe('missing')
  })

  it('tabs computed returns 3 tabs', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.tabs).toHaveLength(3)
    expect(wrapper.vm.tabs.map((t) => t.key)).toEqual(['missing', 'installed', 'ignored'])
  })

  it('getComputerList calls searchComputerBasedOnPatchApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getComputerList({}, [], 10, 0)
    expect(mockSearchComputerBasedOnPatchApi).toHaveBeenCalledWith(1, 'missing', {}, [], 10, 0)
  })

  it('handleSubmit calls createComputerApi with resourceId', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleSubmit({ computerIds: [1] })
    expect(mockCreateComputerApi).toHaveBeenCalledWith(1, { computerIds: [1] })
  })

  it('handleDelete calls manualpatchDeleteApi and emits refresh', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleDelete({ id: 5 })
    expect(mockManualpatchDeleteApi).toHaveBeenCalledWith(1, [5])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['endpoint']])
  })

  it('handleRefresh emits refresh with endpoint', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleRefresh()
    expect(wrapper.emitted('refresh')[0]).toEqual([['endpoint']])
  })

  it('handleFetchComputers calls searchComputerApi with excludedIds from items', async () => {
    const wrapper = mountComponent()
    const filters = { name: 'test' }
    const items = [{ id: 10 }, { id: 20 }]
    await wrapper.vm.handleFetchComputers(filters, [], 10, 0, items)
    expect(mockSearchComputerApi).toHaveBeenCalledWith(
      { name: 'test', excludedIds: [10, 20] },
      [],
      10,
      0
    )
  })

  it('handleBulkDelete calls manualpatchDeleteApi and emits refresh', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleBulkDelete([3, 4])
    expect(mockManualpatchDeleteApi).toHaveBeenCalledWith(1, [3, 4])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['endpoint']])
  })

  it('allowActions returns false when route moduleName is PATCH and source is patch_scanning', () => {
    const wrapper = mountComponent({ resource: { source: 'patch_scanning' } })
    expect(wrapper.vm.allowActions).toBe(false)
  })

  it('allowActions returns true when source is manual', () => {
    const wrapper = mountComponent({ resource: { source: 'manual' } })
    expect(wrapper.vm.allowActions).toBe(true)
  })

  it('allowActions returns true when source is not patch_scanning', () => {
    const wrapper = mountComponent({ resource: { source: 'other' } })
    expect(wrapper.vm.allowActions).toBe(true)
  })
})
