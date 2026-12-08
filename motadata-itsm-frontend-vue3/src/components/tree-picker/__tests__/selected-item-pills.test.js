import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter', SPACE: ' ' },
}))

vi.mock('@utils/value', () => ({
  getDropdownItemValue: (item) =>
    typeof item === 'object' ? item.id || item.value || item.key : item,
}))

import SelectedItemPills from '../selected-item-pills.vue'

describe('SelectedItemPills', () => {
  const mountComponent = (props = {}) =>
    shallowMount(SelectedItemPills, {
      props: {
        value: ['Item 1', 'Item 2', 'Item 3'],
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('keeps the remove icon on pills that are not locked', () => {
    const wrapper = mountComponent({ value: ['Item 1'], closable: true })
    expect(wrapper.findAllComponents({ name: 'MTag' })[0].attributes('closable')).toBe('true')
  })

  it('drops the remove icon on a locked pill', () => {
    const wrapper = mountComponent({
      value: ['Item 1', 'Item 2'],
      maxItems: 2,
      closable: true,
      lockedKeys: ['Item 2'],
    })
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    expect(tags[0].attributes('closable')).toBe('true')
    expect(tags[1].attributes('closable')).not.toBe('true')
  })

  it('does not emit close for a locked pill on keyboard remove', async () => {
    const wrapper = mountComponent({ value: ['Item 1'], closable: true, lockedKeys: ['Item 1'] })
    await wrapper.findComponent({ name: 'MTag' }).trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('renders text-only when textOnly is true', () => {
    const wrapper = mountComponent({ textOnly: true })
    expect(wrapper.text()).toContain('Item 1,Item 2,Item 3')
  })

  it('renders MTag for each visible item (up to maxItems)', () => {
    const wrapper = mountComponent({ maxItems: 2 })
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    // 2 visible + 1 overflow tag
    expect(tags.length).toBeGreaterThanOrEqual(2)
  })

  it('defaults maxItems to 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.maxItems).toBe(1)
  })

  it('renders nothing when value is empty', () => {
    const wrapper = mountComponent({ value: [] })
    // Should not render MTag components
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    expect(tags).toHaveLength(0)
  })

  it('emits close with item value on tag close', () => {
    const wrapper = mountComponent({
      value: [{ id: 1, name: 'A' }],
      closable: true,
      maxItems: 5,
    })
    const tag = wrapper.findComponent({ name: 'MTag' })
    if (tag.exists()) {
      tag.vm.$emit('close')
      expect(wrapper.emitted('close')).toBeTruthy()
    }
  })

  it('displays object text/name/label property', () => {
    const wrapper = mountComponent({
      value: [{ text: 'Display Text' }],
      maxItems: 5,
    })
    expect(wrapper.text()).toContain('Display Text')
  })

  it('falls back to name when text is missing', () => {
    const wrapper = mountComponent({ value: [{ name: 'NameOnly' }], maxItems: 5 })
    expect(wrapper.text()).toContain('NameOnly')
  })

  it('falls back to label when text and name are missing', () => {
    const wrapper = mountComponent({ value: [{ label: 'LabelOnly' }], maxItems: 5 })
    expect(wrapper.text()).toContain('LabelOnly')
  })

  it('renders MPopper (overflow) component when items exceed maxItems', () => {
    const wrapper = mountComponent({ value: ['a', 'b', 'c', 'd'], maxItems: 2 })
    expect(wrapper.findComponent({ name: 'MPopper' }).exists()).toBe(true)
  })

  it('renders MPopover (overflow) when usePopover=true and items exceed maxItems', () => {
    const wrapper = mountComponent({ value: ['a', 'b', 'c', 'd'], maxItems: 2, usePopover: true })
    expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
  })

  it('does not render overflow popper when value fits within maxItems', () => {
    const wrapper = mountComponent({ value: ['a'], maxItems: 1 })
    expect(wrapper.text()).not.toContain('+')
  })

  it('handleKeydown emits close on Enter', () => {
    const wrapper = mountComponent({ value: [{ id: 5, text: 'A' }], maxItems: 5 })
    wrapper.vm.$.setupState.handleKeydown({ key: 'Enter' }, { id: 5, text: 'A' })
    expect(wrapper.emitted('close')).toBeTruthy()
    expect(wrapper.emitted('close')[0]).toEqual([5])
  })

  it('handleKeydown emits close on Space', () => {
    const wrapper = mountComponent({ value: [{ id: 5, text: 'A' }], maxItems: 5 })
    wrapper.vm.$.setupState.handleKeydown({ key: ' ' }, { id: 5, text: 'A' })
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('handleKeydown does NOT emit close for other keys', () => {
    const wrapper = mountComponent({ value: [{ id: 5 }], maxItems: 5 })
    wrapper.vm.$.setupState.handleKeydown({ key: 'a' }, { id: 5 })
    expect(wrapper.emitted('close')).toBeFalsy()
  })

  it('contentSlotName is "content" when usePopover=true', () => {
    const wrapper = mountComponent({ usePopover: true, value: ['a', 'b'], maxItems: 1 })
    expect(wrapper.vm.$.setupState.contentSlotName).toBe('content')
  })

  it('contentSlotName is "default" when usePopover=false', () => {
    const wrapper = mountComponent({ usePopover: false, value: ['a', 'b'], maxItems: 1 })
    expect(wrapper.vm.$.setupState.contentSlotName).toBe('default')
  })

  it('renders nothing visible when value contains only falsy values', () => {
    const wrapper = mountComponent({ value: [null, false, 0, ''], textOnly: false })
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    expect(tags).toHaveLength(0)
  })

  it('vertical class added when vertical=true', () => {
    const wrapper = mountComponent({ value: ['a'], vertical: true })
    expect(wrapper.find('.flex-col').exists()).toBe(true)
  })

  it('wrap class added when wrap=true', () => {
    const wrapper = mountComponent({ value: ['a'], wrap: true })
    expect(wrapper.find('.flex-wrap').exists()).toBe(true)
  })
})
