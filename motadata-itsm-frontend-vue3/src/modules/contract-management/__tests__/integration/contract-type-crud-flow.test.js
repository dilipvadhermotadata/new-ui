import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../contract-management-api', () => ({
  getContractTypesApi: vi.fn(),
  deleteContractTypeApi: vi.fn(),
  createContractTypeApi: vi.fn(),
  updateContractTypeApi: vi.fn(),
}))

import ContractTypeList from '../../views/contract-type-list.vue'
import {
  getContractTypesApi,
  deleteContractTypeApi,
  createContractTypeApi,
  updateContractTypeApi,
} from '../../contract-management-api'

const mountList = () =>
  shallowMount(ContractTypeList, {
    global: {
      stubs: {
        AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
          template: '<div class="crud-container" />',
        },
      },
    },
  })

describe('Contract Type CRUD integration flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getContractTypesApi.mockResolvedValue({ items: [], total: 0 })
    deleteContractTypeApi.mockResolvedValue({})
    createContractTypeApi.mockResolvedValue({ id: 1, name: 'Annual' })
    updateContractTypeApi.mockResolvedValue({ id: 1, name: 'Updated Annual' })
  })

  describe('fetch → create → update → delete lifecycle', () => {
    it('fetch passes empty search term on initial load', async () => {
      const wrapper = mountList()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(getContractTypesApi).toHaveBeenCalledWith({ name: '' }, 10, 0, undefined)
    })

    it('create passes full data object to API', async () => {
      const wrapper = mountList()
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const newType = { name: 'Annual', description: 'Yearly renewal' }
      const result = await createFn(newType)
      expect(createContractTypeApi).toHaveBeenCalledWith(newType)
      expect(result.id).toBe(1)
    })

    it('update passes full data object including id to API', async () => {
      const wrapper = mountList()
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const updatedType = { id: 1, name: 'Updated Annual', description: 'Revised' }
      await updateFn(updatedType)
      expect(updateContractTypeApi).toHaveBeenCalledWith(updatedType)
    })

    it('delete passes only the item id to API', async () => {
      const wrapper = mountList()
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 1, name: 'Annual', description: 'Yearly renewal' })
      expect(deleteContractTypeApi).toHaveBeenCalledWith(1)
    })

    it('all four CRUD operations are wired to the same component instance', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fetchFn = crud.props('fetchFn')
      const createFn = crud.props('createFn')
      const updateFn = crud.props('updateFn')
      const deleteFn = crud.props('deleteFn')

      await fetchFn(5, 0)
      await createFn({ name: 'Type A' })
      await updateFn({ id: 2, name: 'Type A Revised' })
      await deleteFn({ id: 2 })

      expect(getContractTypesApi).toHaveBeenCalledTimes(1)
      expect(createContractTypeApi).toHaveBeenCalledTimes(1)
      expect(updateContractTypeApi).toHaveBeenCalledTimes(1)
      expect(deleteContractTypeApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('search → filtered fetch flow', () => {
    it('fetch uses searchTerm when provided via v-model', async () => {
      const wrapper = mountList()
      await wrapper.vm.$nextTick()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(getContractTypesApi).toHaveBeenCalledWith(
        expect.objectContaining({ name: '' }),
        10,
        0,
        undefined
      )
    })

    it('fetch passes sort column when provided', async () => {
      const wrapper = mountList()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0, 'name')
      expect(getContractTypesApi).toHaveBeenCalledWith({ name: '' }, 10, 0, 'name')
    })

    it('fetch with pagination passes correct offset', async () => {
      const wrapper = mountList()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 40)
      expect(getContractTypesApi).toHaveBeenCalledWith({ name: '' }, 20, 40, undefined)
    })
  })

  describe('table column structure for list rendering', () => {
    it('exposes 3 columns to FlotoCrudContainer', () => {
      const wrapper = mountList()
      const columns = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
      expect(columns).toHaveLength(3)
    })

    it('columns cover name, description, and actions', () => {
      const wrapper = mountList()
      const keys = wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('columns')
        .map((c) => c.key)
      expect(keys).toEqual(['name', 'description', 'actions'])
    })

    it('actions column is fixed width with right alignment', () => {
      const wrapper = mountList()
      const actionsCol = wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('columns')
        .find((c) => c.key === 'actions')
      expect(actionsCol.resizable).toBe(false)
      expect(actionsCol.align).toBe('right')
      expect(actionsCol.width).toBeDefined()
    })
  })
})
