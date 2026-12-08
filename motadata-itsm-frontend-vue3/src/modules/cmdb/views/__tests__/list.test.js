/**
 * Test type: Component (shallow)
 * Covers: views/list.vue — CiList
 *  - renders
 *  - initial state (loading, searchTerm, selectedCiType, filteredData)
 *  - getCiTypes fetches and sets state
 *  - searchTerm watcher filters data
 *  - handleTypeSelected resets page and sets selectedCiType
 *  - getCITypeSystemNameById returns correct systemName
 *  - isHardwareCIType computed
 *  - backLink computed returns ''
 *  - flatCITypes computed
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ---- vi.hoisted lets us declare mocks before any imports ----
const { mockCmdbPageReset, mockGetCITypeApi } = vi.hoisted(() => ({
  mockCmdbPageReset: vi.fn(),
  mockGetCITypeApi: vi.fn(),
}))

// ---- mocks ----
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb', ASSET: 'asset' },
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({ cmdbPageReset: mockCmdbPageReset })),
}))

vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({})),
}))

vi.mock('@state/ci-type/api', () => ({
  getCITypeApi: mockGetCITypeApi,
}))

vi.mock('@modules/admin/components/marked-content.vue', () => ({
  default: { name: 'MarkedContent', template: '<div><slot /></div>' },
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: {
    name: 'HierarchyExplorer',
    template: '<div><slot :item="{}" :toggle="()=>{}" /></div>',
  },
}))

vi.mock('@/modules/asset-management/components/asset-type-item.vue', () => ({
  default: { name: 'AssetTypeItem', template: '<div />' },
}))

vi.mock('@src/modules/asset/views/list.vue', () => ({
  default: { name: 'AssetList', template: '<div />' },
}))

vi.mock('@data/recursive', () => ({
  searchRecursive: vi.fn((term, data) => data.filter((d) => d.name.includes(term))),
  collapseAll: vi.fn((data) => data),
  findValuePath: vi.fn(() => []),
  flattenRecursive: vi.fn((data) => {
    const result = []
    const flatten = (items) => {
      items.forEach((item) => {
        result.push(item)
        if (item.children) flatten(item.children)
      })
    }
    flatten(data)
    return result
  }),
}))

import CiList from '../list.vue'

// Provide a global stub for HierarchyExplorer that renders its default slot
// with a safe item object so the template doesn't throw
const globalStubs = {
  HierarchyExplorer: {
    name: 'HierarchyExplorer',
    template: '<div><slot :item="{ id: null }" :toggle="() => {}" /></div>',
  },
  MarkedContent: {
    name: 'MarkedContent',
    template: '<div><slot /></div>',
  },
}

const mockCITypes = [
  {
    id: 1,
    name: 'Hardware',
    systemName: 'Hardware',
    children: [{ id: 2, name: 'Server', systemName: 'Server', children: [] }],
  },
  { id: 3, name: 'Software', systemName: 'Software', children: [] },
]

describe('CiList (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetCITypeApi.mockResolvedValue(mockCITypes)
  })

  function createWrapper() {
    return shallowMount(CiList, {
      global: {
        stubs: globalStubs,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with loading = true', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.loading).toBe(true)
  })

  it('starts with empty searchTerm', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })

  it('starts with empty selectedCiType', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.selectedCiType).toEqual({})
  })

  it('backLink computed returns empty string', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.backLink).toBe('')
  })

  it('getCiTypes sets ciTypes and selects first item', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.ciTypes).toEqual(mockCITypes)
    expect(state.selectedCiType).toEqual(mockCITypes[0])
  })

  it('getCiTypes sets loading = false after fetching', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('getCiTypes sets openIds from first item', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    expect(wrapper.vm.$.setupState.openIds).toEqual([1])
  })

  it('getCiTypes handles empty response (no items)', async () => {
    mockGetCITypeApi.mockResolvedValueOnce([])
    const wrapper = createWrapper()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.selectedCiType).toEqual({})
    expect(state.openIds).toEqual([])
  })

  it('flatCITypes flattens nested ciTypes', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.flatCITypes.length).toBeGreaterThan(0)
  })

  it('getCITypeSystemNameById returns correct systemName', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const fn = wrapper.vm.$.setupState.getCITypeSystemNameById
    expect(fn(1)).toBe('Hardware')
    expect(fn(2)).toBe('Server')
  })

  it('getCITypeSystemNameById returns empty string for unknown id', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const fn = wrapper.vm.$.setupState.getCITypeSystemNameById
    expect(fn(999)).toBe('')
  })

  it('handleTypeSelected calls cmdbPageReset when available', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleTypeSelected({ id: 3, name: 'Software' })
    expect(mockCmdbPageReset).toHaveBeenCalledTimes(1)
  })

  it('handleTypeSelected updates selectedCiType after nextTick', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleTypeSelected({ id: 3, name: 'Software' })
    await wrapper.vm.$nextTick()
    expect(state.selectedCiType).toEqual({ id: 3, name: 'Software' })
  })

  it('searchTerm watcher calls searchRecursive when term is set', async () => {
    const { searchRecursive } = await import('@data/recursive')
    const wrapper = createWrapper()
    await flushPromises()
    wrapper.vm.$.setupState.searchTerm = 'Hard'
    await wrapper.vm.$nextTick()
    expect(searchRecursive).toHaveBeenCalledWith('Hard', expect.any(Array))
  })

  it('searchTerm watcher calls collapseAll when term is cleared', async () => {
    const { collapseAll } = await import('@data/recursive')
    const wrapper = createWrapper()
    await flushPromises()
    wrapper.vm.$.setupState.searchTerm = 'Hard'
    await wrapper.vm.$nextTick()
    wrapper.vm.$.setupState.searchTerm = ''
    await wrapper.vm.$nextTick()
    expect(collapseAll).toHaveBeenCalled()
  })

  it('isHardwareCIType returns false for non-hardware type', async () => {
    const { findValuePath } = await import('@data/recursive')
    vi.mocked(findValuePath).mockReturnValue(['Software'])
    const wrapper = createWrapper()
    await flushPromises()
    expect(wrapper.vm.$.setupState.isHardwareCIType).toBe(false)
  })

  it('isHardwareCIType returns true when path contains Hardware', async () => {
    const { findValuePath } = await import('@data/recursive')
    vi.mocked(findValuePath).mockReturnValue(['Hardware', 'Server'])
    const wrapper = createWrapper()
    await flushPromises()
    wrapper.vm.$.setupState.selectedCiType = { id: 2 }
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.isHardwareCIType).toBe(true)
  })
})
