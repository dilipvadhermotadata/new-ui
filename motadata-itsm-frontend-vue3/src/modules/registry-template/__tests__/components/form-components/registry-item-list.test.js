/**
 * Test type: Component
 * Covers: registry-item-list.vue — CRUD callbacks (add generates id and emits update,
 * update replaces by id, delete filters by id), and tableColumns shape.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('../../../components/form-components/registry-item-form.vue', () => ({
  default: {
    name: 'RegistryItemForm',
    props: ['formData', 'resetForm', 'disabled'],
    template: '<div class="stub-item-form" />',
  },
}))

import RegistryItemList from '../../../components/form-components/registry-item-list.vue'

const refreshMock = vi.fn()

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'perPage'],
  setup(_props, { expose }) {
    expose({ refresh: refreshMock })
  },
  template: '<div class="stub-crud" />',
}

const mountList = (props = {}) =>
  mount(RegistryItemList, {
    props: {
      modelValue: [],
      ...props,
    },
    global: {
      stubs: { FlotoCrudContainer: crudStub },
    },
  })

describe('RegistryItemList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('configures the seven expected columns in order', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('columns').map((c) => c.key)).toEqual([
      'itemAction',
      'headerKey',
      'subKey',
      'dataType',
      'valueName',
      'valueData',
      'actions',
    ])
  })

  it('actions column has fixed width 120px', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    const actionsColumn = crud.props('columns').find((c) => c.key === 'actions')
    expect(actionsColumn.width).toBe('120px')
  })

  describe('fetchFn', () => {
    it('returns the current modelValue wrapped in items', async () => {
      const items = [{ id: 1 }]
      const wrapper = mountList({ modelValue: items })
      const fetch = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      const res = await fetch()
      expect(res.items).toEqual(items)
    })

    it('returns empty items when modelValue is null', async () => {
      const wrapper = mountList({ modelValue: null })
      const fetch = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      const res = await fetch()
      expect(res.items).toEqual([])
    })
  })

  describe('addRegistryItem', () => {
    it('generates an id, appends to list, and emits update:modelValue', async () => {
      const wrapper = mountList({
        modelValue: [{ id: 'a', itemAction: 'write_value' }],
      })
      const create = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const result = await create({ itemAction: 'add_key', subKey: 'foo' })

      expect(result).toEqual({ itemAction: 'add_key', subKey: 'foo', id: 'gen-id' })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual([
        { id: 'a', itemAction: 'write_value' },
        { itemAction: 'add_key', subKey: 'foo', id: 'gen-id' },
      ])
    })
  })

  describe('updateRegistryItem', () => {
    it('replaces the matching item by id and emits new array', async () => {
      const wrapper = mountList({
        modelValue: [
          { id: 'a', subKey: 'old-a' },
          { id: 'b', subKey: 'old-b' },
        ],
      })
      const update = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const updated = { id: 'a', subKey: 'new-a' }
      const result = await update(updated)

      expect(result).toBe(updated)
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toEqual([
        { id: 'a', subKey: 'new-a' },
        { id: 'b', subKey: 'old-b' },
      ])
    })
  })

  describe('deleteRegistryItem', () => {
    it('filters out the item by id, emits new array, and triggers refresh', async () => {
      const wrapper = mountList({
        modelValue: [
          { id: 'a' },
          { id: 'b' },
          { id: 'c' },
        ],
      })
      const del = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await del({ id: 'b' })

      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toEqual([{ id: 'a' }, { id: 'c' }])
      expect(refreshMock).toHaveBeenCalled()
    })
  })

  it('passes per-page=10000 to disable pagination on the embedded list', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('perPage')).toBe(10000)
  })
})

// Slot-rendering stub — calls all named slots with controllable item data
const makeCrudSlotStub = (slotItem = {}, formItem = {}) => ({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'perPage'],
  setup(_props, { expose, slots }) {
    expose({ refresh: refreshMock })
    return () =>
      h('div', { class: 'stub-crud' }, [
        slots['add-controls']?.({ create: vi.fn() }),
        slots['form-header']?.({ item: formItem }),
        slots['form-actions']?.({ submit: vi.fn(), cancel: vi.fn(), item: formItem, processing: false }),
        slots.itemAction?.({ item: slotItem }),
        slots.headerKey?.({ item: slotItem }),
        slots.dataType?.({ item: slotItem }),
        slots.subKey?.({ item: slotItem }),
        slots.valueName?.({ item: slotItem }),
        slots.valueData?.({ item: slotItem }),
        slots.actions?.({ item: slotItem, remove: vi.fn(), edit: vi.fn() }),
      ])
  },
})

const mountListWithSlots = (slotItem = {}, formItem = {}, extraProps = {}) =>
  mount(RegistryItemList, {
    props: { modelValue: [], ...extraProps },
    global: { stubs: { FlotoCrudContainer: makeCrudSlotStub(slotItem, formItem) } },
  })

describe('cell renderers (slot templates)', () => {
  it('itemAction shows matching option text', () => {
    const wrapper = mountListWithSlots({ itemAction: 'write_value' })
    expect(wrapper.text()).toContain('Write Value')
  })

  it('itemAction falls back to --- for unknown key', () => {
    const wrapper = mountListWithSlots({ itemAction: 'unknown_action' })
    expect(wrapper.text()).toContain('---')
  })

  it('headerKey shows matching option text', () => {
    const wrapper = mountListWithSlots({ headerKey: 'hkey_local_machine' })
    expect(wrapper.text()).toContain('HKEY_LOCAL_MACHINE')
  })

  it('headerKey falls back to --- for unknown key', () => {
    const wrapper = mountListWithSlots({ headerKey: 'unknown_key' })
    expect(wrapper.text()).toContain('---')
  })

  it('dataType shows matching option text', () => {
    const wrapper = mountListWithSlots({ dataType: 'reg_sz' })
    expect(wrapper.text()).toContain('REG_SZ')
  })

  it('dataType falls back to --- for unknown key', () => {
    const wrapper = mountListWithSlots({ dataType: 'unknown_type' })
    expect(wrapper.text()).toContain('---')
  })

  it('subKey shows value when present', () => {
    const wrapper = mountListWithSlots({ subKey: 'Software\\MyApp' })
    expect(wrapper.text()).toContain('Software\\MyApp')
  })

  it('subKey shows --- when absent', () => {
    const wrapper = mountListWithSlots({})
    expect(wrapper.text()).toContain('---')
  })

  it('valueName shows value when present', () => {
    const wrapper = mountListWithSlots({ valueName: 'MyValue' })
    expect(wrapper.text()).toContain('MyValue')
  })

  it('valueName shows --- when absent', () => {
    const wrapper = mountListWithSlots({ valueName: '' })
    expect(wrapper.text()).toContain('---')
  })

  it('valueData shows value when present', () => {
    const wrapper = mountListWithSlots({ valueData: '42' })
    expect(wrapper.text()).toContain('42')
  })

  it('valueData shows --- when absent', () => {
    const wrapper = mountListWithSlots({ valueData: '' })
    expect(wrapper.text()).toContain('---')
  })
})

describe('form-header slot', () => {
  it('uses "edit" label when item has an existing id', () => {
    const wrapper = mountListWithSlots({}, { id: 'existing-id' })
    expect(wrapper.text()).toContain('edit')
  })

  it('uses "add" label when item has no id', () => {
    const wrapper = mountListWithSlots({}, {})
    expect(wrapper.text()).toContain('add')
  })
})

describe('form-actions slot', () => {
  it('shows "update" button text when item has id', () => {
    const wrapper = mountListWithSlots({}, { id: 'existing-id' })
    expect(wrapper.text()).toContain('update')
  })

  it('shows "add" button text when item has no id', () => {
    const wrapper = mountListWithSlots({}, {})
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    const addBtn = buttons.find((b) => b.text() === 'add')
    expect(addBtn).toBeDefined()
  })
})

describe('add-controls slot', () => {
  it('renders the Add Registry Item button', () => {
    const wrapper = mountListWithSlots()
    expect(wrapper.find('#add-registry-item-btn').exists()).toBe(true)
  })

  it('Add Registry Item button is disabled when disabled prop is true', () => {
    const wrapper = mountListWithSlots({}, {}, { disabled: true })
    expect(wrapper.find('#add-registry-item-btn').attributes('disabled')).toBeDefined()
  })
})

describe('actions slot', () => {
  it('delete button has invisible class when disabled=true', () => {
    const wrapper = mountListWithSlots({ id: '1' }, {}, { disabled: true })
    expect(wrapper.html()).toContain('invisible')
  })

  it('delete button does not have invisible class when disabled=false', () => {
    const wrapper = mountListWithSlots({ id: '1' }, {}, { disabled: false })
    expect(wrapper.html()).not.toContain('invisible')
  })
})
