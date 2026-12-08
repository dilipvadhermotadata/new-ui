import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const apiState = vi.hoisted(() => ({
  getProjectTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createProjectTypeApi: vi.fn().mockResolvedValue({}),
  removeProjectTypeApi: vi.fn().mockResolvedValue({}),
  updateProjectTypeApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../project-management-api', () => ({
  getProjectTypesApi: (...args) => apiState.getProjectTypesApi(...args),
  createProjectTypeApi: (...args) => apiState.createProjectTypeApi(...args),
  removeProjectTypeApi: (...args) => apiState.removeProjectTypeApi(...args),
  updateProjectTypeApi: (...args) => apiState.updateProjectTypeApi(...args),
}))

const storeState = vi.hoisted(() => ({
  fetchProjectTypes: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/state/project-type/helpers', () => ({
  useProjectTypeMethods: () => ({
    fetchProjectTypes: (...args) => storeState.fetchProjectTypes(...args),
  }),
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

import ProjectTypeList from '../views/project-type-list.vue'

const mountList = () =>
  mount(ProjectTypeList, {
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
              sampleItem: { id: 1, name: 'sample' },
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

describe('project-management views/project-type-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiState.getProjectTypesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    apiState.createProjectTypeApi = vi.fn().mockResolvedValue({})
    apiState.removeProjectTypeApi = vi.fn().mockResolvedValue({})
    apiState.updateProjectTypeApi = vi.fn().mockResolvedValue({})
    storeState.fetchProjectTypes = vi.fn().mockResolvedValue(undefined)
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
    it('fetch-fn calls getProjectTypesApi with empty qual + (pageSize, offset)', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('fetchFn')(50, 100)

      expect(apiState.getProjectTypesApi).toHaveBeenCalledWith({}, 50, 100)
    })

    it('create-fn delegates to createProjectTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('createFn')({ name: 'new' })

      expect(apiState.createProjectTypeApi).toHaveBeenCalledWith({ name: 'new' })
    })

    it('update-fn delegates to updateProjectTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('updateFn')({ id: 5, name: 'edit' })

      expect(apiState.updateProjectTypeApi).toHaveBeenCalledWith({ id: 5, name: 'edit' })
    })

    it('delete-fn delegates to removeProjectTypeApi', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('deleteFn')({ id: 5 })

      expect(apiState.removeProjectTypeApi).toHaveBeenCalledWith({ id: 5 })
    })
  })

  describe('store cache refresh after mutation', () => {
    // Project types have no socket invalidation, so each admin mutation must
    // force-refresh the Pinia store cache or pickers elsewhere go stale.
    it('create-fn force-refreshes the project-type store cache', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('createFn')({ name: 'new' })

      expect(storeState.fetchProjectTypes).toHaveBeenCalledWith({ force: true })
    })

    it('update-fn force-refreshes the project-type store cache', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('updateFn')({ id: 5, name: 'edit' })

      expect(storeState.fetchProjectTypes).toHaveBeenCalledWith({ force: true })
    })

    it('delete-fn force-refreshes the project-type store cache', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await crud.props('deleteFn')({ id: 5 })

      expect(storeState.fetchProjectTypes).toHaveBeenCalledWith({ force: true })
    })

    it('does not refresh the cache when the mutation API rejects', async () => {
      apiState.updateProjectTypeApi = vi.fn().mockRejectedValue(new Error('fail'))
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      await expect(crud.props('updateFn')({ id: 5 })).rejects.toThrow('fail')
      expect(storeState.fetchProjectTypes).not.toHaveBeenCalled()
    })
  })

  describe('AddForm slot', () => {
    it('binds type="project_type" and use-color=true', () => {
      const wrapper = mountList()
      const addForm = wrapper.findComponent({ name: 'AddForm' })
      expect(addForm.props('type')).toBe('project_type')
      expect(addForm.props('useColor')).toBe(true)
    })

    it('passes the createFn and updateFn from the API', () => {
      const wrapper = mountList()
      const addForm = wrapper.findComponent({ name: 'AddForm' })
      expect(typeof addForm.props('createFn')).toBe('function')
      expect(typeof addForm.props('updateFn')).toBe('function')
    })

    it('renders the add_project_type translation in the heading slot', () => {
      const wrapper = mountList()
      expect(wrapper.text()).toContain('add_project_type')
    })
  })

  describe('Item slot', () => {
    it('binds type="project_type", use-color and hide-default-action', () => {
      const wrapper = mountList()
      const item = wrapper.findComponent({ name: 'Item' })
      expect(item.props('type')).toBe('project_type')
      expect(item.props('useColor')).toBe(true)
      expect(item.props('hideDefaultAction')).toBe(true)
    })

    it('forwards the slot item to the Item component', () => {
      const wrapper = mountList()
      const item = wrapper.findComponent({ name: 'Item' })
      expect(item.props('item')).toEqual({ id: 1, name: 'sample' })
    })
  })
})
