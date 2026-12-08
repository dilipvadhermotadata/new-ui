import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getChangeTypesApi, createChangeTypeApi, removeChangeTypeApi, updateChangeTypeApi } =
  vi.hoisted(() => ({
    getChangeTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createChangeTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
    removeChangeTypeApi: vi.fn().mockResolvedValue({}),
    updateChangeTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  }))

vi.mock('../../change-management-api', () => ({
  getChangeTypesApi,
  createChangeTypeApi,
  removeChangeTypeApi,
  updateChangeTypeApi,
}))

const { fetchChangeTypes } = vi.hoisted(() => ({
  fetchChangeTypes: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeMethods: () => ({ fetchChangeTypes }),
}))

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    template: '<div class="stub-SortableListItem"><slot /></div>',
  },
}))

vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: {
    name: 'SingleItem',
    props: ['item', 'useColor', 'hideDefaultAction', 'type'],
    template: '<div class="stub-SingleItem" />',
  },
}))

vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: {
    name: 'AddForm',
    props: ['defaultValue', 'useColor', 'type', 'createFn', 'updateFn'],
    template: '<div class="stub-AddForm"><slot name="heading" /><slot name="trigger" /></div>',
  },
}))

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['defaultItem', 'perPage', 'scrollable', 'fetchFn', 'updateFn', 'createFn', 'deleteFn'],
    template:
      '<div class="stub-FlotoCrudContainer"><slot name="form" :submit="() => {}" :defaultItem="defaultItem" /></div>',
  },
}

import ChangeTypeList from '../change-type-list.vue'

const mountList = () => shallowMount(ChangeTypeList, { global: { stubs } })

describe('views/change-type-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders inside AdminPage', () => {
    expect(mountList().find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer with default-item color and large per-page', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('defaultItem')).toEqual({ color: '#a5bad0' })
    expect(crud.props('perPage')).toBe(10000)
    expect(crud.props('scrollable')).toBe(false)
  })

  it('wires fetchFn → getChangeTypesApi with empty filter and pagination args', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(20, 40)
    expect(getChangeTypesApi).toHaveBeenCalledWith({}, 20, 40)
  })

  it('wires createFn → createChangeTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('createFn')({ name: 'X' })
    expect(createChangeTypeApi).toHaveBeenCalledWith({ name: 'X' })
  })

  it('wires updateFn → updateChangeTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('updateFn')({ id: 8, name: 'Y' })
    expect(updateChangeTypeApi).toHaveBeenCalledWith({ id: 8, name: 'Y' })
  })

  it('wires deleteFn → removeChangeTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 12 })
    expect(removeChangeTypeApi).toHaveBeenCalledWith({ id: 12 })
  })

  it('renders the AddForm with type="change_type" and useColor=true', () => {
    const addForm = mountList().findComponent({ name: 'AddForm' })
    expect(addForm.props('type')).toBe('change_type')
    expect(addForm.props('useColor')).toBe(true)
  })

  describe('store cache refresh after mutation', () => {
    // Change types have no socket invalidation, so each admin mutation must
    // force-refresh the Pinia store cache or pickers elsewhere go stale.
    it('createFn force-refreshes the change-type store cache', async () => {
      const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('createFn')({ name: 'X' })
      expect(fetchChangeTypes).toHaveBeenCalledWith({ force: true })
    })

    it('updateFn force-refreshes the change-type store cache', async () => {
      const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('updateFn')({ id: 8, name: 'Y' })
      expect(fetchChangeTypes).toHaveBeenCalledWith({ force: true })
    })

    it('deleteFn force-refreshes the change-type store cache', async () => {
      const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('deleteFn')({ id: 12 })
      expect(fetchChangeTypes).toHaveBeenCalledWith({ force: true })
    })

    it('does not refresh the cache when the mutation API rejects', async () => {
      updateChangeTypeApi.mockRejectedValueOnce(new Error('fail'))
      const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
      await expect(crud.props('updateFn')({ id: 8 })).rejects.toThrow('fail')
      expect(fetchChangeTypes).not.toHaveBeenCalled()
    })
  })

  describe('rendered rows and add trigger', () => {
    const refreshSpy = vi.fn()
    const updateSpy = vi.fn()
    const removeSpy = vi.fn()
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['defaultItem'],
      methods: { refresh: () => refreshSpy() },
      template: `<div class="crud">
        <slot name="form" :submit="() => {}" :defaultItem="defaultItem" />
        <slot name="item" :item="{ id: 7, name: 'Row' }" :update="updateSpy" :remove="removeSpy" />
      </div>`,
      setup: () => ({ updateSpy, removeSpy }),
    }
    const mountRows = () =>
      mount(ChangeTypeList, {
        global: {
          stubs: {
            AdminPage: stubs.AdminPage,
            FlotoCrudContainer: CrudStub,
            MIcon: { name: 'MIcon', template: '<i class="icon" />' },
          },
        },
      })

    beforeEach(() => {
      refreshSpy.mockClear()
      updateSpy.mockClear()
      removeSpy.mockClear()
    })

    it('renders one list item bound to the row', () => {
      const item = mountRows().findComponent({ name: 'SingleItem' })
      expect(item.props('item')).toEqual({ id: 7, name: 'Row' })
    })

    it('forwards item update and remove events to the crud callbacks', () => {
      const item = mountRows().findComponent({ name: 'SingleItem' })
      item.vm.$emit('update', { id: 7 })
      item.vm.$emit('remove')
      expect(updateSpy).toHaveBeenCalledWith({ id: 7 })
      expect(removeSpy).toHaveBeenCalledWith({ id: 7, name: 'Row' })
    })

    it('keyboard activation on the add icon clicks the trigger link', async () => {
      const wrapper = mountRows()
      const link = wrapper.find('a')
      const clicked = vi.fn()
      link.element.addEventListener('click', clicked)
      await wrapper.find('.icon').trigger('keydown', { key: 'Enter' })
      expect(clicked).toHaveBeenCalledTimes(1)
    })

    it('refresh delegates to the crud container', () => {
      mountRows().vm.$.setupState.refresh()
      expect(refreshSpy).toHaveBeenCalledTimes(1)
    })
  })
})
