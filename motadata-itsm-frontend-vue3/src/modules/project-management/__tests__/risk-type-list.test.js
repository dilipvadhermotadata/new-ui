import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const apiState = vi.hoisted(() => ({
  getRiskTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createRiskTypeApi: vi.fn().mockResolvedValue({}),
  removeRiskTypeApi: vi.fn().mockResolvedValue({}),
  updateRiskTypeApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../project-management-api', () => ({
  getRiskTypesApi: (...args) => apiState.getRiskTypesApi(...args),
  createRiskTypeApi: (...args) => apiState.createRiskTypeApi(...args),
  removeRiskTypeApi: (...args) => apiState.removeRiskTypeApi(...args),
  updateRiskTypeApi: (...args) => apiState.updateRiskTypeApi(...args),
}))

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    template: '<div class="sortable-stub"><slot /></div>',
    props: ['disabled', 'useMargin', 'useSeperator', 'useBg'],
  },
}))

vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: {
    name: 'Item',
    template: '<div class="item-stub" />',
    props: {
      item: { default: null },
      useColor: { type: Boolean, default: false },
      hideDefaultAction: { type: Boolean, default: false },
      type: { type: String, default: '' },
    },
    emits: ['update', 'remove'],
  },
}))

vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: {
    name: 'AddForm',
    template:
      '<div class="add-form-stub"><slot name="heading" /><slot name="trigger" /></div>',
    props: {
      defaultValue: { default: null },
      useColor: { type: Boolean, default: false },
      type: { type: String, default: '' },
      createFn: { type: Function, default: null },
      updateFn: { type: Function, default: null },
    },
    emits: ['submit'],
  },
}))

import RiskTypeList from '../views/risk-type-list.vue'

const mountList = () =>
  mount(RiskTypeList, {
    global: {
      stubs: {
        AdminPage: { name: 'AdminPage', template: '<div class="admin-page-stub"><slot /></div>' },
        MRow: { name: 'MRow', template: '<div><slot /></div>', props: ['gutter'] },
        MCol: { name: 'MCol', template: '<div><slot /></div>', props: ['size'] },
        MIcon: { name: 'MIcon', template: '<i />', props: ['name', 'size', 'id'] },
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          template:
            '<div class="crud-stub">' +
            '<slot name="form" :submit="onSubmit" :defaultItem="{ color: \'#a5bad0\' }" />' +
            '<slot name="item" :item="sampleItem" :edit="onEdit" :update="onUpdate" :remove="onRemove" />' +
            '</div>',
          props: ['defaultItem', 'perPage', 'scrollable', 'fetchFn', 'updateFn', 'createFn', 'deleteFn'],
          data() {
            return {
              sampleItem: { id: 7, name: 'high-risk' },
              onSubmit: vi.fn(),
              onEdit: vi.fn(),
              onUpdate: vi.fn(),
              onRemove: vi.fn(),
            }
          },
        },
      },
    },
  })

describe('project-management views/risk-type-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiState.getRiskTypesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    apiState.createRiskTypeApi = vi.fn().mockResolvedValue({})
    apiState.removeRiskTypeApi = vi.fn().mockResolvedValue({})
    apiState.updateRiskTypeApi = vi.fn().mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes the default item color to the CrudContainer', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('defaultItem')).toEqual({ color: '#a5bad0' })
  })

  it('uses per-page=10000 and scrollable=false', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('perPage')).toBe(10000)
    expect(crud.props('scrollable')).toBe(false)
  })

  describe('CrudContainer callbacks', () => {
    it('fetch-fn calls getRiskTypesApi with empty qual + (pageSize, offset)', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('fetchFn')(25, 50)

      expect(apiState.getRiskTypesApi).toHaveBeenCalledWith({}, 25, 50)
    })

    it('create-fn delegates to createRiskTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('createFn')({ name: 'low' })

      expect(apiState.createRiskTypeApi).toHaveBeenCalledWith({ name: 'low' })
    })

    it('update-fn delegates to updateRiskTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('updateFn')({ id: 9, name: 'high' })

      expect(apiState.updateRiskTypeApi).toHaveBeenCalledWith({ id: 9, name: 'high' })
    })

    it('delete-fn delegates to removeRiskTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('deleteFn')({ id: 9 })

      expect(apiState.removeRiskTypeApi).toHaveBeenCalledWith({ id: 9 })
    })
  })

  describe('AddForm slot', () => {
    it('binds type="project_risk" and use-color=true', () => {
      const wrapper = mountList()
      const addForm = wrapper.findComponent({ name: 'AddForm' })
      expect(addForm.props('type')).toBe('project_risk')
      expect(addForm.props('useColor')).toBe(true)
    })

    it('passes createFn and updateFn from the API', () => {
      const wrapper = mountList()
      const addForm = wrapper.findComponent({ name: 'AddForm' })
      expect(typeof addForm.props('createFn')).toBe('function')
      expect(typeof addForm.props('updateFn')).toBe('function')
    })

    it('renders the add_project_risk translation in the heading slot', () => {
      const wrapper = mountList()
      expect(wrapper.text()).toContain('add_project_risk')
    })
  })

  describe('Item slot', () => {
    it('binds type="project_risk", use-color and hide-default-action', () => {
      const wrapper = mountList()
      const item = wrapper.findComponent({ name: 'Item' })
      expect(item.props('type')).toBe('project_risk')
      expect(item.props('useColor')).toBe(true)
      expect(item.props('hideDefaultAction')).toBe(true)
    })

    it('forwards the slot item to the Item component', () => {
      const wrapper = mountList()
      const item = wrapper.findComponent({ name: 'Item' })
      expect(item.props('item')).toEqual({ id: 7, name: 'high-risk' })
    })
  })
})
