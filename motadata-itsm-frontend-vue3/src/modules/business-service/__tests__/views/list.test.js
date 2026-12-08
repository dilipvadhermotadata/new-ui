import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../business-service-api', () => ({
  getBusinessServiceApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteBusinessServiceApi: vi.fn().mockResolvedValue({}),
  createBusinessServiceApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateBusinessServiceApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

import List from '../../views/list.vue'
import {
  getBusinessServiceApi,
  deleteBusinessServiceApi,
  createBusinessServiceApi,
  updateBusinessServiceApi,
} from '../../business-service-api'

const AdminPageStub = {
  name: 'AdminPage',
  props: ['removeScroll'],
  template: '<div class="stub-AdminPage"><slot /></div>',
}

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: {
    fetchFn: Function,
    deleteFn: Function,
    updateFn: Function,
    createFn: Function,
    columns: Array,
    asTable: Boolean,
  },
  template: '<div class="stub-FlotoCrudContainer"></div>',
}

describe('BusinessServiceList (views/list.vue)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(List, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: FlotoCrudContainerStub,
        },
      },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AdminPage wrapper', () => {
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
  })

  it('renders FlotoCrudContainer inside AdminPage', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  describe('tableColumns', () => {
    it('passes 3 columns to FlotoCrudContainer', () => {
      const columns = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
      expect(columns).toHaveLength(3)
    })

    it('includes name column', () => {
      const keys = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns').map((c) => c.key)
      expect(keys).toContain('name')
    })

    it('includes description column', () => {
      const keys = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns').map((c) => c.key)
      expect(keys).toContain('description')
    })

    it('includes actions column', () => {
      const keys = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns').map((c) => c.key)
      expect(keys).toContain('actions')
    })

    it('actions column has fixed width', () => {
      const actionsCol = wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('columns')
        .find((c) => c.key === 'actions')
      expect(actionsCol.width).toBeDefined()
    })
  })

  describe('getServices (fetch-fn)', () => {
    it('calls getBusinessServiceApi with filter from searchTerm', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(getBusinessServiceApi).toHaveBeenCalledWith(
        expect.objectContaining({ filter: '' }),
        10,
        0
      )
    })

    it('passes limit and offset to the API', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(25, 50)
      expect(getBusinessServiceApi).toHaveBeenCalledWith(expect.any(Object), 25, 50)
    })
  })

  describe('deleteService (delete-fn)', () => {
    it('calls deleteBusinessServiceApi with the item id', async () => {
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 42 })
      expect(deleteBusinessServiceApi).toHaveBeenCalledWith(42)
    })

    it('extracts only the id from the item object', async () => {
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 99, name: 'Should not be passed' })
      expect(deleteBusinessServiceApi).toHaveBeenCalledWith(99)
      expect(deleteBusinessServiceApi).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'Should not be passed' }))
    })
  })

  describe('createServiceApi (create-fn)', () => {
    it('calls createBusinessServiceApi with the full data object', async () => {
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const data = { name: 'New Service', description: 'Desc' }
      await createFn(data)
      expect(createBusinessServiceApi).toHaveBeenCalledWith(data)
    })
  })

  describe('updateServiceApi (update-fn)', () => {
    it('calls updateBusinessServiceApi with the full data object', async () => {
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const data = { id: 1, name: 'Updated', description: 'New desc' }
      await updateFn(data)
      expect(updateBusinessServiceApi).toHaveBeenCalledWith(data)
    })
  })
})

describe('BusinessServiceList — slot rendering', () => {
  const makeSlotStub = (itemOverride = {}) => ({
    name: 'FlotoCrudContainer',
    props: {
      fetchFn: Function,
      deleteFn: Function,
      updateFn: Function,
      createFn: Function,
      columns: Array,
      asTable: Boolean,
    },
    setup() {
      const refreshList = () => {}
      const create = () => {}
      const submit = () => {}
      const cancel = () => {}
      const edit = () => {}
      const remove = () => {}
      return { refreshList, create, submit, cancel, edit, remove, item: itemOverride }
    },
    template: `
      <div class="stub-FlotoCrudContainer">
        <slot name="add-controls" :refreshList="refreshList" :create="create" />
        <slot name="form-header" :item="item" />
        <slot name="form-items" :item="item" />
        <slot name="form-actions" :submit="submit" :cancel="cancel" :processing="false" :item="item" />
        <table><tbody>
          <tr><slot name="name" :item="item" :edit="edit" /></tr>
          <tr><slot name="actions" :item="item" :remove="remove" :edit="edit" /></tr>
        </tbody></table>
      </div>
    `,
  })

  const mountWithItem = (itemOverride = {}) => {
    setActivePinia(createPinia())
    return shallowMount(List, {
      global: {
        stubs: {
          AdminPage: {
            name: 'AdminPage',
            props: ['removeScroll'],
            template: '<div class="stub-AdminPage"><slot /></div>',
          },
          FlotoCrudContainer: makeSlotStub(itemOverride),
        },
      },
    })
  }

  it('add-controls slot renders a search input', () => {
    const wrapper = mountWithItem()
    expect(wrapper.find('#search-box').exists()).toBe(true)
  })

  it('add-controls slot renders a create-business-service button', () => {
    const wrapper = mountWithItem()
    expect(wrapper.find('.m-align-button').exists()).toBe(true)
  })

  it('form-header slot shows "create" label when item has no id', () => {
    const wrapper = mountWithItem({ id: null, name: '' })
    expect(wrapper.html()).toContain('create')
  })

  it('form-header slot shows "update" label when item has an id', () => {
    const wrapper = mountWithItem({ id: 5, name: 'Existing' })
    expect(wrapper.html()).toContain('update')
  })

  it('form-items slot renders name input', () => {
    const wrapper = mountWithItem({ name: '', description: '' })
    expect(wrapper.find('#name-input').exists()).toBe(true)
  })

  it('form-items slot renders description input', () => {
    const wrapper = mountWithItem({ name: '', description: '' })
    expect(wrapper.find('#description-input').exists()).toBe(true)
  })

  it('form-actions slot shows "create" button text when item has no id', () => {
    const wrapper = mountWithItem({ id: null })
    expect(wrapper.find('#create-update-btn').text()).toContain('create')
  })

  it('form-actions slot shows "update" button text when item has an id', () => {
    const wrapper = mountWithItem({ id: 3 })
    expect(wrapper.find('#create-update-btn').text()).toContain('update')
  })

  it('form-actions slot renders a cancel button', () => {
    const wrapper = mountWithItem()
    expect(wrapper.find('#cancel-btn').exists()).toBe(true)
  })

  it('name slot renders item name text', () => {
    const wrapper = mountWithItem({ id: 1, name: 'EmailService' })
    expect(wrapper.html()).toContain('EmailService')
  })

  it('actions slot renders the edit anchor link', () => {
    const wrapper = mountWithItem({ id: 2, name: 'Test' })
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)
  })

  it('actions slot renders the actions container with edit and delete controls', () => {
    const wrapper = mountWithItem({ id: 2, name: 'Test' })
    expect(wrapper.find('.flex.items-center').exists()).toBe(true)
  })
})
