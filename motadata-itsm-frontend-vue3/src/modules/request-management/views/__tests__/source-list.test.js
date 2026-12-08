import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

const { mockFetchSource, mockGetSourceApi } = vi.hoisted(() => ({
  mockFetchSource: vi.fn().mockResolvedValue([]),
  mockGetSourceApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/state/source/helpers', () => ({
  useSourceMethods: vi.fn(() => ({ fetchSource: mockFetchSource })),
}))

vi.mock('@/state/source', () => ({
  getSourceApi: mockGetSourceApi,
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: { name: 'HierarchyExplorer', template: '<div />' },
}))

vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: { name: 'Item', template: '<div />' },
}))

vi.mock('@/modules/asset-management/components/software-list-category-form.vue', () => ({
  default: { name: 'AddForm', template: '<div />' },
}))

vi.mock('../../source-api', () => ({
  createSourcesApi: vi.fn().mockResolvedValue([{ id: 1 }]),
  removeSourceApi: vi.fn().mockResolvedValue({}),
  updateSourcesApi: vi.fn().mockResolvedValue({}),
  updateSourceApi: vi.fn().mockResolvedValue({ id: 1, name: 'Updated' }),
}))

import SourceList from '../source-list.vue'
import {
  createSourcesApi,
  removeSourceApi,
  updateSourcesApi,
  updateSourceApi,
} from '../../source-api'

describe('views/source-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSourceApi.mockResolvedValue([])
  })

  const mountComponent = () =>
    shallowMount(SourceList, {
      global: {
        stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getSourceApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetSourceApi).toHaveBeenCalled()
  })

  it('populates data from getSourceApi response', async () => {
    mockGetSourceApi.mockResolvedValueOnce([{ id: 1, name: 'Email' }])
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.data).toHaveLength(1)
  })

  it('sets loading to false after getSourceApi completes', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('addFn returns a resolved promise with the item', async () => {
    const wrapper = mountComponent()
    const item = { id: 99, name: 'Test' }
    const result = await wrapper.vm.$.setupState.addFn(item)
    expect(result).toEqual(item)
  })

  it('createFn delegates to createSourcesApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.createFn([{ name: 'Web' }])
    expect(createSourcesApi).toHaveBeenCalledWith([{ name: 'Web' }])
  })

  it('bulkUpdateFn delegates to updateSourcesApi', async () => {
    const wrapper = mountComponent()
    const items = [{ id: 1, name: 'Email' }]
    await wrapper.vm.$.setupState.bulkUpdateFn(items)
    expect(updateSourcesApi).toHaveBeenCalledWith(items)
  })

  it('removeFn delegates to removeSourceApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.removeFn({ id: 5 })
    expect(removeSourceApi).toHaveBeenCalledWith({ id: 5 })
  })

  it('updateFn delegates to updateSourceApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.updateFn({ id: 1, name: 'Phone' }, [{ id: 1, name: 'Email' }])
    expect(updateSourceApi).toHaveBeenCalledWith({ id: 1, name: 'Phone' })
  })

  it('updateFn propagates default=true to all other items in list', async () => {
    updateSourceApi.mockResolvedValueOnce({ id: 2, name: 'Web', default: true })
    const wrapper = mountComponent()
    await flushPromises()
    const currentList = [
      { id: 1, name: 'Email', default: true },
      { id: 2, name: 'Web', default: false },
    ]
    await wrapper.vm.$.setupState.updateFn({ id: 2, name: 'Web', default: true }, currentList)
    await flushPromises()
    const data = wrapper.vm.$.setupState.data
    const item1 = data.find((d) => d.id === 1)
    const item2 = data.find((d) => d.id === 2)
    expect(item1.default).toBe(false)
    expect(item2.default).toBe(true)
  })
})
