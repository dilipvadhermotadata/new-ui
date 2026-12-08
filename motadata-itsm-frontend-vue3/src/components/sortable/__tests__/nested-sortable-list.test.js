import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('./sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: [
      'modelValue',
      'childKey',
      'disabled',
      'groupName',
      'allowDrop',
      'ghostClass',
      'chosenClass',
      'filter',
    ],
    emits: ['update', 'add', 'remove'],
    template:
      '<div class="stub-sortable-list"><slot name="item" v-for="item in modelValue" :item="item" :updateItem="() => {}" /></div>',
  },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

import NestedSortableList from '../nested-sortable-list.vue'

const items = [
  { id: 1, name: 'Item A', guid: 'a1', children: [], expanded: false },
  { id: 2, name: 'Item B', guid: 'b2', children: [], expanded: false },
  { id: 3, name: 'Item C', guid: 'c3', children: [], expanded: true },
]

const defaultProps = {
  sortable: true,
  modelValue: items,
  updateChildren: vi.fn().mockResolvedValue(),
  maxLevel: 3,
}

const mountComp = (props = {}) =>
  mount(NestedSortableList, {
    props: { ...defaultProps, ...props },
  })

describe('NestedSortableList', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes disabled=false to SortableList when sortable is true', () => {
    const wrapper = mountComp({ sortable: true })
    const sortable = wrapper.findComponent({ name: 'SortableList' })
    expect(sortable.props('disabled')).toBe(false)
  })

  it('passes disabled=true to SortableList when sortable is false', () => {
    const wrapper = mountComp({ sortable: false })
    const sortable = wrapper.findComponent({ name: 'SortableList' })
    expect(sortable.props('disabled')).toBe(true)
  })

  it('handleItemsUpdated emits change with parent', async () => {
    const parent = { id: 10, name: 'Parent' }
    const wrapper = mountComp({ parent })
    const state = wrapper.vm.$.setupState
    const updatedItems = [items[1], items[0]]
    state.handleItemsUpdated({ items: updatedItems, updatedItems })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toMatchObject({
      items: updatedItems,
      parent,
    })
  })

  it('handleItemsUpdated emits move event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleItemsUpdated({ items: [], updatedItems: [] })
    expect(wrapper.emitted('move')).toBeTruthy()
  })

  it('handleAddItem emits change with new item inserted', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const newItem = { id: 4, name: 'Item D', guid: 'd4' }
    state.handleAddItem({ item: newItem, index: 1 })
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].items).toHaveLength(4)
    expect(emitted[0][0].items[1]).toMatchObject(newItem)
  })

  it('handleAddItem emits add event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = { item: { id: 4 }, index: 0 }
    state.handleAddItem(event)
    expect(wrapper.emitted('add')).toBeTruthy()
    expect(wrapper.emitted('add')[0][0]).toEqual(event)
  })

  it('handleRemoveItem filters item by guid and emits change', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleRemoveItem({ item: items[0] })
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].items).toHaveLength(2)
    expect(emitted[0][0].items.find((i) => i.guid === 'a1')).toBeUndefined()
  })

  it('handleRemoveItem emits remove event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = { item: items[1] }
    state.handleRemoveItem(event)
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.emitted('remove')[0][0]).toEqual(event)
  })

  it('handleChildrenReplace sets expanded and children on parent', () => {
    const parent = { id: 1, expanded: false, children: [] }
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const newChildren = [{ id: 10, name: 'Child' }]
    state.handleChildrenReplace(newChildren, parent)
    expect(parent.expanded).toBe(true)
    expect(parent.children).toEqual(newChildren)
  })

  it('handleItemExpand toggles item expanded', () => {
    const item = { id: 1, expanded: false }
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleItemExpand(item)
    expect(item.expanded).toBe(true)
    state.handleItemExpand(item)
    expect(item.expanded).toBe(false)
  })

  it('handleChildrenChange calls updateChildren prop', () => {
    const updateChildren = vi.fn().mockResolvedValue()
    const wrapper = mountComp({ updateChildren })
    const state = wrapper.vm.$.setupState
    const parent = { id: 1, children: [{ id: 10 }] }
    const newChildren = [{ id: 10 }, { id: 11 }]
    state.handleChildrenChange(newChildren, parent)
    expect(updateChildren).toHaveBeenCalledWith(newChildren, parent)
  })

  it('applies sortable-list class at level 1', () => {
    const wrapper = mountComp({ level: 1 })
    const sortable = wrapper.findComponent({ name: 'SortableList' })
    expect(sortable.classes()).toContain('sortable-list')
  })

  it('applies sortable-list-child class at level > 1', () => {
    const wrapper = mountComp({ level: 2 })
    const sortable = wrapper.findComponent({ name: 'SortableList' })
    expect(sortable.classes()).toContain('sortable-list-child')
  })

  it('defaults level to 1', () => {
    const wrapper = mountComp()
    const sortable = wrapper.findComponent({ name: 'SortableList' })
    expect(sortable.classes()).toContain('sortable-list')
  })

  it('renders the item-footer slot per item with item and level', () => {
    const wrapper = mount(NestedSortableList, {
      props: { ...defaultProps, level: 2 },
      slots: {
        'item-footer':
          '<template #item-footer="{ item, level }"><i class="footer">{{ item.name }}-{{ level }}</i></template>',
      },
    })
    const texts = wrapper.findAll('.footer').map((f) => f.text())
    expect(texts).toContain('Item A-2')
    expect(texts).toContain('Item B-2')
  })

  it('renders no footer when the item-footer slot is not provided', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.footer').exists()).toBe(false)
    expect(wrapper.vm.$slots['item-footer']).toBeUndefined()
  })

  it('places the footer after the item content', () => {
    const wrapper = mount(NestedSortableList, {
      props: defaultProps,
      slots: {
        item: '<template #item="{ item }"><b class="body">{{ item.name }}</b></template>',
        'item-footer': '<template #item-footer><i class="footer" /></template>',
      },
    })
    const html = wrapper.html()
    expect(html.indexOf('class="body"')).toBeLessThan(html.indexOf('class="footer"'))
  })
})
