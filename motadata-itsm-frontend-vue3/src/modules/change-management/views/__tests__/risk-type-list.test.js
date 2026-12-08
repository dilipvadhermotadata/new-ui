import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getRiskTypesApi, createRiskTypeApi, removeRiskTypeApi, updateRiskTypeApi } = vi.hoisted(
  () => ({
    getRiskTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createRiskTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
    removeRiskTypeApi: vi.fn().mockResolvedValue({}),
    updateRiskTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  })
)

vi.mock('../../change-management-api', () => ({
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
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
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /></div>',
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['defaultItem', 'perPage', 'scrollable', 'fetchFn', 'updateFn', 'createFn', 'deleteFn'],
    template:
      '<div class="stub-FlotoCrudContainer"><slot name="form" :submit="() => {}" :defaultItem="defaultItem" /></div>',
  },
}

import RiskTypeList from '../risk-type-list.vue'

const mountList = () => shallowMount(RiskTypeList, { global: { stubs } })

describe('views/risk-type-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders inside AdminPage', () => {
    expect(mountList().find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer with default-item color and large per-page', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.exists()).toBe(true)
    expect(crud.props('defaultItem')).toEqual({ color: '#a5bad0' })
    expect(crud.props('perPage')).toBe(10000)
    expect(crud.props('scrollable')).toBe(false)
  })

  it('wires fetchFn → getRiskTypesApi with empty filter and pagination args', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(50, 100)
    expect(getRiskTypesApi).toHaveBeenCalledWith({}, 50, 100)
  })

  it('wires createFn → createRiskTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('createFn')({ name: 'A' })
    expect(createRiskTypeApi).toHaveBeenCalledWith({ name: 'A' })
  })

  it('wires updateFn → updateRiskTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('updateFn')({ id: 5, name: 'B' })
    expect(updateRiskTypeApi).toHaveBeenCalledWith({ id: 5, name: 'B' })
  })

  it('wires deleteFn → removeRiskTypeApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 9 })
    expect(removeRiskTypeApi).toHaveBeenCalledWith({ id: 9 })
  })

  it('renders the AddForm with type="change_risk" and useColor=true', () => {
    const wrapper = mountList()
    const addForm = wrapper.findComponent({ name: 'AddForm' })
    expect(addForm.exists()).toBe(true)
    expect(addForm.props('type')).toBe('change_risk')
    expect(addForm.props('useColor')).toBe(true)
    expect(addForm.props('createFn')).toBe(wrapper.vm.addRiskType)
    expect(addForm.props('updateFn')).toBe(wrapper.vm.updateRiskType)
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
      mount(RiskTypeList, {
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
