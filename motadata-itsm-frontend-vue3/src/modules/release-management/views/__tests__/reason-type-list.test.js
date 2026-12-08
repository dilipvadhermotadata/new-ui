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

vi.mock('../../api/reason-type-api', () => ({
  getReasonTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createReasonTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeReasonTypeApi: vi.fn().mockResolvedValue({}),
  updateReasonTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

import ReasonTypeList from '../reason-type-list.vue'
import {
  getReasonTypesApi,
  createReasonTypeApi,
  removeReasonTypeApi,
  updateReasonTypeApi,
} from '../../api/reason-type-api'

describe('views/reason-type-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComponent = () =>
    shallowMount(ReasonTypeList, {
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

  it('passes fetch-fn that delegates to getReasonTypesApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    getReasonTypesApi.mockResolvedValueOnce({ items: [{ id: 3 }], total: 1 })
    await crudContainer.props('fetchFn')(10, 0)
    expect(getReasonTypesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('passes create-fn that delegates to createReasonTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('createFn')({ name: 'Planned' })
    expect(createReasonTypeApi).toHaveBeenCalledWith({ name: 'Planned' })
  })

  it('passes delete-fn that delegates to removeReasonTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('deleteFn')({ id: 8 })
    expect(removeReasonTypeApi).toHaveBeenCalledWith({ id: 8 })
  })

  it('passes update-fn that delegates to updateReasonTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('updateFn')({ id: 8, name: 'Unplanned' })
    expect(updateReasonTypeApi).toHaveBeenCalledWith({ id: 8, name: 'Unplanned' })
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
