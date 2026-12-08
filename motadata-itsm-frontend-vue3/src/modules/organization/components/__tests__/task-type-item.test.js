import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@components/hoverable-action.vue', () => ({
  default: {
    template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
    name: 'HoverableAction',
  },
}))
vi.mock('@components/inline-edit/inline-edit.vue', () => ({
  default: {
    template: '<div><slot name="item-renderer" :edit="() => {}" /></div>',
    name: 'InlineEdit',
    props: ['modelValue', 'itemStyle'],
    emits: ['update:modelValue', 'currentEditing'],
  },
}))

import TaskTypeItem from '../task-type-item.vue'

function mount(props = {}) {
  return shallowMount(TaskTypeItem, {
    props: { taskType: { id: 1, name: 'Bug Fix', canEdit: true, canDelete: true }, ...props },
  })
}

describe('TaskTypeItem component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits update when inline edit changes', async () => {
    const wrapper = mount()
    const inline = wrapper.findComponent({ name: 'InlineEdit' })
    await inline.vm.$emit('update:modelValue', 'Updated Name')
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toMatchObject({ name: 'Updated Name' })
  })

  it('emits current-editing when inline edit fires', async () => {
    const wrapper = mount()
    const inline = wrapper.findComponent({ name: 'InlineEdit' })
    await inline.vm.$emit('currentEditing', true)
    expect(wrapper.emitted('current-editing')).toBeTruthy()
  })

  it('disabled prop defaults to false', () => {
    expect(mount().props('disabled')).toBe(false)
  })

  it('accepts disabled prop', () => {
    expect(mount({ disabled: true }).props('disabled')).toBe(true)
  })

  it('respects taskType prop', () => {
    const taskType = { id: 5, name: 'Custom Task', canEdit: false, canDelete: false }
    expect(mount({ taskType }).props('taskType')).toEqual(taskType)
  })

  it('emits update with full taskType including id', async () => {
    const wrapper = mount({ taskType: { id: 7, name: 'Old', canEdit: true } })
    const inline = wrapper.findComponent({ name: 'InlineEdit' })
    await inline.vm.$emit('update:modelValue', 'New Name')
    const emit = wrapper.emitted('update')[0][0]
    expect(emit.id).toBe(7)
    expect(emit.name).toBe('New Name')
    expect(emit.canEdit).toBe(true)
  })

  it('emits current-editing with the passed value', async () => {
    const wrapper = mount()
    const inline = wrapper.findComponent({ name: 'InlineEdit' })
    await inline.vm.$emit('currentEditing', false)
    expect(wrapper.emitted('current-editing')[0][0]).toBe(false)
  })

  it('renders InlineEdit component', () => {
    const wrapper = mount()
    expect(wrapper.findComponent({ name: 'InlineEdit' }).exists()).toBe(true)
  })

  it('passes modelValue prop to InlineEdit', () => {
    const wrapper = mount({ taskType: { id: 1, name: 'Test', canEdit: true } })
    const inline = wrapper.findComponent({ name: 'InlineEdit' })
    expect(inline.props('modelValue')).toBe('Test')
  })
})
