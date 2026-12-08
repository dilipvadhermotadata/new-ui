import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: {
    name: 'VueDraggable',
    props: [
      'modelValue',
      'group',
      'animation',
      'fallbackOnBody',
      'swapThreshold',
      'ghostClass',
      'disabled',
      'chosenClass',
      'clone',
      'tag',
    ],
    emits: ['update:modelValue', 'update', 'add', 'remove', 'start', 'end'],
    template: `<div class="stub-draggable"><slot /></div>`,
  },
}))

vi.mock('@utils/arr', () => ({
  move: vi.fn((arr, from, to) => {
    const result = [...arr]
    const [item] = result.splice(from, 1)
    result.splice(to, 0, item)
    return result
  }),
}))

import SortableList from '../sortable-list.vue'

const items = [
  { id: 1, name: 'Item A', guid: 'a1' },
  { id: 2, name: 'Item B', guid: 'b2' },
  { id: 3, name: 'Item C', guid: 'c3' },
]

describe('SortableList', () => {
  it('renders without errors', () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes disabled prop to VueDraggable', () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items, disabled: true },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    expect(draggable.props('disabled')).toBe(true)
  })

  it('handleMove emits update:modelValue', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const state = wrapper.vm.$.setupState
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('update', {
      oldDraggableIndex: 0,
      newDraggableIndex: 2,
      data: items[0],
    })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleMove emits change', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('update', {
      oldDraggableIndex: 0,
      newDraggableIndex: 1,
      data: items[0],
    })
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleMove emits update with correct data', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('update', {
      oldDraggableIndex: 0,
      newDraggableIndex: 1,
      data: items[0],
    })
    const updateEmit = wrapper.emitted('update')
    expect(updateEmit).toBeTruthy()
    expect(updateEmit[0][0]).toMatchObject({ index: 1, item: items[0] })
  })

  it('handleAdd emits add', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    const newItem = { id: 4, name: 'Item D' }
    await draggable.vm.$emit('add', { clonedData: newItem, newDraggableIndex: 3 })
    expect(wrapper.emitted('add')).toBeTruthy()
    expect(wrapper.emitted('add')[0][0]).toMatchObject({ item: newItem, index: 3 })
  })

  it('handleRemove emits remove', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('remove', { data: items[0], oldDraggableIndex: 0 })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.emitted('remove')[0][0]).toMatchObject({ item: items[0], index: 0 })
  })

  it('handleDragStart emits drag-start', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('start', { event: 'start' })
    expect(wrapper.emitted('drag-start')).toBeTruthy()
  })

  it('handleDragEnd emits drag-end', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const draggable = wrapper.findComponent({ name: 'VueDraggable' })
    await draggable.vm.$emit('end', { event: 'end' })
    expect(wrapper.emitted('drag-end')).toBeTruthy()
  })

  it('handleUpdateItem updates item by guid and emits', async () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items },
    })
    const state = wrapper.vm.$.setupState
    const updatedItem = { id: 2, name: 'Item B Updated', guid: 'b2' }
    state.handleUpdateItem(updatedItem)
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][1]).toMatchObject({ name: 'Item B Updated' })
  })

  it('putFn returns true when allowDrop is true', () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items, allowDrop: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.putFn()).toBe(true)
  })

  it('putFn returns false when allowDrop is false', () => {
    const wrapper = mount(SortableList, {
      props: { modelValue: items, allowDrop: false },
    })
    const state = wrapper.vm.$.setupState
    expect(state.putFn()).toBe(false)
  })
})
