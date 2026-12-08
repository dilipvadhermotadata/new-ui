import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTask: vi.fn(() => true),
    canArchiveTask: vi.fn(() => true),
  }),
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'itemStyle'],
    emits: ['update:modelValue'],
    template: `<div class="stub-inline-edit"><slot name="item-renderer" :edit="() => {}" /></div>`,
  },
}))

vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    template: `<div class="stub-hoverable-action"><slot :stickAction="() => {}" :unstickAction="() => {}" /></div>`,
  },
}))

import CheckListItem from '../check-list-item.vue'

const defaultProps = {
  resource: { moduleName: 'request', id: 1 },
  status: { id: 10, name: 'Task 1', checked: false },
}

describe('CheckListItem', () => {
  it('renders without errors', () => {
    const wrapper = mount(CheckListItem, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('displays status name', () => {
    const wrapper = mount(CheckListItem, { props: defaultProps })
    expect(wrapper.find('.item-title').text()).toBe('Task 1')
  })

  it('emits update with new name when InlineEdit changes', async () => {
    const wrapper = mount(CheckListItem, { props: defaultProps })
    const inlineEdit = wrapper.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'New Task Name')
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toMatchObject({ name: 'New Task Name', id: 10 })
  })

  it('emits update with checked state when checkbox changes', async () => {
    const wrapper = mount(CheckListItem, { props: defaultProps })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    await checkbox.vm.$emit('update:modelValue', true)
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toMatchObject({ checked: true, id: 10 })
  })

  it('disables checkbox when disabled prop is true', () => {
    const wrapper = mount(CheckListItem, {
      props: { ...defaultProps, disabled: true },
    })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    // disabled falls through as an attribute on the stub since it's not declared as a prop
    expect(checkbox.attributes('disabled')).toBeDefined()
  })

  it('hides HoverableAction when disabled', () => {
    const wrapper = mount(CheckListItem, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.findComponent({ name: 'HoverableAction' }).exists()).toBe(false)
  })

  it('shows HoverableAction when not disabled', () => {
    const wrapper = mount(CheckListItem, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'HoverableAction' }).exists()).toBe(true)
  })

  describe('title and actions', () => {
    it('strikes through a checked item', () => {
      const wrapper = mount(CheckListItem, {
        props: { ...defaultProps, status: { ...defaultProps.status, checked: true } },
      })
      expect(wrapper.find('.item-title').classes()).toEqual(
        expect.arrayContaining(['text-body', 'line-through', 'text-detail-faint'])
      )
    })

    it('keeps an unchecked item in the normal text colour', () => {
      const classes = mount(CheckListItem, { props: defaultProps }).find('.item-title').classes()
      expect(classes).toContain('text-detail')
      expect(classes).not.toContain('line-through')
    })

    it('uses the lucide delete icon, with no Font Awesome fallback', () => {
      const html = mount(CheckListItem, { props: defaultProps }).html()
      expect(html).toContain('lucide-trash-2')
      expect(html).not.toContain('pencil')
      expect(html).not.toContain('times-circle')
    })
  })
})
