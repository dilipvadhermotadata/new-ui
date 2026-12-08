import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: { name: 'SortableListItem', template: '<div><slot /></div>' },
}))

vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: { name: 'Item', template: '<div />' },
}))

vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: { name: 'AddForm', template: '<div />' },
}))

vi.mock('../../api/release-type-api', () => ({
  getReleaseTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createReleaseTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeReleaseTypeApi: vi.fn().mockResolvedValue({}),
  updateReleaseTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

import ReleaseTypeList from '../release-type-list.vue'
import {
  getReleaseTypesApi,
  createReleaseTypeApi,
  removeReleaseTypeApi,
  updateReleaseTypeApi,
} from '../../api/release-type-api'

describe('views/release-type-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComponent = () =>
    shallowMount(ReleaseTypeList, {
      global: {
        stubs: {
          AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['fetchFn', 'updateFn', 'createFn', 'deleteFn', 'perPage', 'scrollable', 'defaultItem'],
            template: '<div />',
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes fetch-fn that delegates to getReleaseTypesApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    getReleaseTypesApi.mockResolvedValueOnce({ items: [{ id: 2 }], total: 1 })
    await crudContainer.props('fetchFn')(10, 0)
    expect(getReleaseTypesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('passes create-fn that delegates to createReleaseTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('createFn')({ name: 'Standard' })
    expect(createReleaseTypeApi).toHaveBeenCalledWith({ name: 'Standard' })
  })

  it('passes delete-fn that delegates to removeReleaseTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('deleteFn')({ id: 3 })
    expect(removeReleaseTypeApi).toHaveBeenCalledWith({ id: 3 })
  })

  it('passes update-fn that delegates to updateReleaseTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('updateFn')({ id: 3, name: 'Emergency' })
    expect(updateReleaseTypeApi).toHaveBeenCalledWith({ id: 3, name: 'Emergency' })
  })

  it('passes per-page of 10000 to FlotoCrudContainer', () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crudContainer.props('perPage')).toBe(10000)
  })

  it('passes default-item with color to FlotoCrudContainer', () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crudContainer.props('defaultItem')).toEqual({ color: '#a5bad0' })
  })
})
