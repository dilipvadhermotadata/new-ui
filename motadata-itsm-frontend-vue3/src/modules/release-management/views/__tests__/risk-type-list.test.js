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

vi.mock('../../api/risk-type-api', () => ({
  getRiskTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createRiskTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeRiskTypeApi: vi.fn().mockResolvedValue({}),
  updateRiskTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

import RiskTypeList from '../risk-type-list.vue'
import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
} from '../../api/risk-type-api'

describe('views/risk-type-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComponent = () =>
    shallowMount(RiskTypeList, {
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

  it('passes fetch-fn that delegates to getRiskTypesApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    getRiskTypesApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    await crudContainer.props('fetchFn')(10, 0)
    expect(getRiskTypesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('passes create-fn that delegates to createRiskTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('createFn')({ name: 'High' })
    expect(createRiskTypeApi).toHaveBeenCalledWith({ name: 'High' })
  })

  it('passes delete-fn that delegates to removeRiskTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('deleteFn')({ id: 5 })
    expect(removeRiskTypeApi).toHaveBeenCalledWith({ id: 5 })
  })

  it('passes update-fn that delegates to updateRiskTypeApi', async () => {
    const wrapper = mountComponent()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crudContainer.props('updateFn')({ id: 5, name: 'Low' })
    expect(updateRiskTypeApi).toHaveBeenCalledWith({ id: 5, name: 'Low' })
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
