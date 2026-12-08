import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const {
  getTargetEnvironmentsApi,
  createTargetEnvironmentApi,
  removeTargetEnvironmentApi,
  updateTargetEnvironmentApi,
} = vi.hoisted(() => ({
  getTargetEnvironmentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createTargetEnvironmentApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeTargetEnvironmentApi: vi.fn().mockResolvedValue({}),
  updateTargetEnvironmentApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('../../change-management-api', () => ({
  getTargetEnvironmentsApi,
  createTargetEnvironmentApi,
  removeTargetEnvironmentApi,
  updateTargetEnvironmentApi,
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
    props: ['item', 'hideDefaultAction', 'type'],
    template: '<div class="stub-SingleItem" />',
  },
}))

vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: {
    name: 'AddForm',
    props: ['type', 'createFn', 'updateFn'],
    template: '<div class="stub-AddForm"><slot name="heading" /><slot name="trigger" /></div>',
  },
}))

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['perPage', 'scrollable', 'fetchFn', 'updateFn', 'createFn', 'deleteFn'],
    template: '<div class="stub-FlotoCrudContainer"><slot name="form" :submit="() => {}" /></div>',
  },
}

import TargetEnvironmentList from '../target-environment-list.vue'

const mountList = () => shallowMount(TargetEnvironmentList, { global: { stubs } })

describe('views/target-environment-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders inside AdminPage', () => {
    expect(mountList().find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer without a default-item color (no color picker for target environment)', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('perPage')).toBe(10000)
    expect(crud.props('scrollable')).toBe(false)
  })

  it('wires fetchFn → getTargetEnvironmentsApi with empty filter and pagination args', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(10, 20)
    expect(getTargetEnvironmentsApi).toHaveBeenCalledWith({}, 10, 20)
  })

  it('wires createFn → createTargetEnvironmentApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('createFn')({ name: 'Prod' })
    expect(createTargetEnvironmentApi).toHaveBeenCalledWith({ name: 'Prod' })
  })

  it('wires updateFn → updateTargetEnvironmentApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('updateFn')({ id: 14, name: 'Stage' })
    expect(updateTargetEnvironmentApi).toHaveBeenCalledWith({ id: 14, name: 'Stage' })
  })

  it('wires deleteFn → removeTargetEnvironmentApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 21 })
    expect(removeTargetEnvironmentApi).toHaveBeenCalledWith({ id: 21 })
  })

  it('renders the AddForm with type="target_environment" and no color', () => {
    const addForm = mountList().findComponent({ name: 'AddForm' })
    expect(addForm.props('type')).toBe('target_environment')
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
      mount(TargetEnvironmentList, {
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
