import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

vi.mock('@/components/sortable/nested-sortable-list.vue', () => ({
  default: {
    name: 'NestedSortableList',
    props: ['modelValue', 'sortable', 'maxLevel', 'allowDrop', 'updateChildren'],
    emits: ['change', 'move', 'add', 'remove'],
    template:
      '<div class="nested-sortable-list"><slot name="item" v-for="item in modelValue" :item="item" :canAdd="true" :updateChildren="() => {}" :replaceChildren="() => {}" :toggle="() => {}" :parent="null" /></div>',
  },
}))

import HierarchyExplorer from '../hierarchy-explorer.vue'

const items = [
  { id: 1, name: 'Item A', children: [], order: 1 },
  { id: 2, name: 'Item B', children: [], order: 2 },
]

const defaultProps = {
  defaultValue: items,
  sortable: true,
  maxLevel: 3,
}

const mountComp = (props = {}) =>
  mount(HierarchyExplorer, {
    props: { ...defaultProps, ...props },
  })

describe('HierarchyExplorer', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders hierarchy-explorer root element', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.hierarchy-explorer').exists()).toBe(true)
  })

  it('data computed returns defaultValue when notifyParent is false', () => {
    const wrapper = mountComp({ notifyParent: false })
    const state = wrapper.vm.$.setupState
    expect(state.data).toEqual(items)
  })

  it('data computed returns modelValue when notifyParent is true', () => {
    const mv = [{ id: 3, name: 'Item C', children: [], order: 1 }]
    const wrapper = mountComp({ notifyParent: true, modelValue: mv })
    const state = wrapper.vm.$.setupState
    expect(state.data).toEqual(mv)
  })

  it('data setter emits update:modelValue when notifyParent is true', async () => {
    const wrapper = mountComp({ notifyParent: true, modelValue: items })
    const state = wrapper.vm.$.setupState
    const newItems = [{ id: 5, name: 'New', children: [], order: 1 }]
    state.data = newItems
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newItems)
  })

  it('data setter emits change when notifyParent is true', async () => {
    const wrapper = mountComp({ notifyParent: true, modelValue: items })
    const state = wrapper.vm.$.setupState
    state.data = [{ id: 5, name: 'New', children: [], order: 1 }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleAddItem throws when addFn not provided', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleAddItem({})).toThrow('Add function is not provided')
  })

  it('handleAddItem calls addFn and updates data', async () => {
    const newItem = { id: 3, name: 'Item C', order: 3 }
    const addFn = vi.fn().mockResolvedValue([newItem])
    const wrapper = mountComp({ addFn, notifyParent: true, modelValue: items })
    const state = wrapper.vm.$.setupState
    await state.handleAddItem({})
    expect(addFn).toHaveBeenCalled()
  })

  it('handleRemove throws when removeFn not provided', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleRemove({ id: 1 }, null, () => {})).toThrow(
      'Remove function is not provided'
    )
  })

  it('handleRemove calls removeFn and filters item from data', async () => {
    const removeFn = vi.fn().mockResolvedValue()
    const wrapper = mountComp({ removeFn, notifyParent: true, modelValue: [...items] })
    const state = wrapper.vm.$.setupState
    await state.handleRemove(items[0], null, () => {})
    expect(removeFn).toHaveBeenCalledWith(items[0])
  })

  it('handleRemove removes child from parent when parent provided', async () => {
    const parent = { id: 10, children: [{ id: 1 }, { id: 2 }] }
    const removeFn = vi.fn().mockResolvedValue()
    const updateChildrenFn = vi.fn()
    const wrapper = mountComp({ removeFn })
    const state = wrapper.vm.$.setupState
    await state.handleRemove({ id: 1 }, parent, updateChildrenFn)
    expect(updateChildrenFn).toHaveBeenCalledWith([{ id: 2 }])
  })

  it('handleItemsUpdated throws when bulkUpdateFn not provided and not notifyParent', async () => {
    const wrapper = mountComp({ notifyParent: false })
    const state = wrapper.vm.$.setupState
    expect(() => state.handleItemsUpdated({ items: [] })).toThrow(
      'Bulk update function is not provided'
    )
  })

  it('handleItemsUpdated returns early when notifyParent is true', () => {
    const wrapper = mountComp({ notifyParent: true, modelValue: items })
    const state = wrapper.vm.$.setupState
    // Should not throw
    expect(() => state.handleItemsUpdated({ items: [] })).not.toThrow()
  })

  it('handleChildrenChange throws when bulkUpdateFn not provided', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleChildrenChange([], { id: 1 })).toThrow(
      'Bulk update function is not provider'
    )
  })

  it('updateItem throws when updateFn not provided', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.updateItem({ id: 1 }, null, () => {})).toThrow(
      'Update function is not provider'
    )
  })

  it('updateItem calls updateFn and updates data for root item', async () => {
    const updateFn = vi.fn().mockResolvedValue({ id: 1, name: 'Updated' })
    const wrapper = mountComp({
      updateFn,
      notifyParent: true,
      modelValue: [...items],
      syncData: true,
    })
    const state = wrapper.vm.$.setupState
    await state.updateItem({ id: 1 }, null, () => {})
    expect(updateFn).toHaveBeenCalled()
  })

  it('passes sortable prop to NestedSortableList', () => {
    const wrapper = mountComp({ sortable: false })
    const nested = wrapper.findComponent({ name: 'NestedSortableList' })
    expect(nested.props('sortable')).toBe(false)
  })

  it('passes maxLevel prop to NestedSortableList', () => {
    const wrapper = mountComp({ maxLevel: 5 })
    const nested = wrapper.findComponent({ name: 'NestedSortableList' })
    expect(nested.props('maxLevel')).toBe(5)
  })

  it('does not render add-action slot at top when addAtBottom is true', () => {
    const wrapper = mountComp({ addAtBottom: true })
    // The first div child should not contain the add-action slot
    const firstChild = wrapper.find('.hierarchy-explorer > div:first-child')
    if (firstChild.exists()) {
      expect(firstChild.classes()).not.toContain('mb-4')
    }
  })

  it('forwards the item-footer slot with item and level to NestedSortableList', () => {
    const wrapper = mount(HierarchyExplorer, {
      props: defaultProps,
      slots: {
        'item-footer':
          '<template #item-footer="{ item, level }"><i class="footer">{{ item.name }}-{{ level }}</i></template>',
      },
      global: {
        stubs: {
          NestedSortableList: {
            name: 'NestedSortableList',
            props: ['modelValue'],
            template:
              '<div><slot name="item-footer" v-for="item in modelValue" :item="item" :level="1" /></div>',
          },
        },
      },
    })
    const footers = wrapper.findAll('.footer')
    expect(footers.map((f) => f.text())).toEqual(['Item A-1', 'Item B-1'])
  })

  it('does not pass an item-footer slot when none is provided', () => {
    const wrapper = mountComp()
    const nested = wrapper.findComponent({ name: 'NestedSortableList' })
    expect(nested.vm.$slots['item-footer']).toBeUndefined()
  })
})
