import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import SortableListItem from '../sortable-list-item.vue'

const mountComp = (props = {}, slots = {}) =>
  mount(SortableListItem, {
    props,
    slots,
  })

describe('SortableListItem', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountComp({}, { default: '<span class="test-slot">Test Content</span>' })
    expect(wrapper.find('.test-slot').exists()).toBe(true)
  })

  it('applies cursor-move class when not disabled', () => {
    const wrapper = mountComp({ disabled: false })
    expect(wrapper.find('.cursor-move').exists()).toBe(true)
  })

  it('does not apply cursor-move when disabled', () => {
    const wrapper = mountComp({ disabled: true })
    expect(wrapper.find('.cursor-move').exists()).toBe(false)
  })

  it('applies active-item class when active', () => {
    const wrapper = mountComp({ active: true })
    expect(wrapper.find('.active-item').exists()).toBe(true)
  })

  it('does not apply active-item when not active', () => {
    const wrapper = mountComp({ active: false })
    expect(wrapper.find('.active-item').exists()).toBe(false)
  })

  it('applies text-neutral class when not active', () => {
    const wrapper = mountComp({ active: false })
    expect(wrapper.find('.text-neutral').exists()).toBe(true)
  })

  it('applies with-bg class when useBg is true', () => {
    const wrapper = mountComp({ useBg: true })
    expect(wrapper.find('.with-bg').exists()).toBe(true)
  })

  it('applies separator class when useSeparator is true', () => {
    const wrapper = mountComp({ useSeparator: true })
    expect(wrapper.find('.seperator').exists()).toBe(true)
  })

  it('applies mb-2 class when useMargin is true', () => {
    const wrapper = mountComp({ useMargin: true })
    expect(wrapper.find('.mb-2').exists()).toBe(true)
  })

  it('applies customClass to container', () => {
    const wrapper = mountComp({ customClass: 'my-custom-class' })
    expect(wrapper.find('.my-custom-class').exists()).toBe(true)
  })

  it('emits click event when container is clicked', async () => {
    const wrapper = mountComp()
    await wrapper.find('.hierarchy-item').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('emits keydown event when key is pressed', async () => {
    const wrapper = mountComp()
    await wrapper.find('.hierarchy-item').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('keydown')).toBeTruthy()
  })
})
