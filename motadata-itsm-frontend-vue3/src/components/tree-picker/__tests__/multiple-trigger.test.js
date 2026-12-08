import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('./selected-item-pills.vue', () => ({
  default: {
    name: 'SelectedItemPills',
    template: '<div />',
    props: ['value', 'closable', 'variant'],
  },
}))

import MultipleTrigger from '../multiple-trigger.vue'

describe('MultipleTrigger', () => {
  const mountComponent = (props = {}) =>
    shallowMount(MultipleTrigger, {
      props: {
        options: [
          { id: 1, name: 'Option 1' },
          { id: 2, name: 'Option 2' },
        ],
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name MultipleTrigger', () => {
    expect(mountComponent().vm.$options.name).toBe('MultipleTrigger')
  })

  it('shows placeholder when no items selected', () => {
    const wrapper = mountComponent({ placeholder: 'Pick items' })
    expect(wrapper.text()).toContain('Pick items')
  })

  it('uses "Select" as default placeholder', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.effectivePlaceholder).toBe('Select')
  })

  it('builds map from options on mount', () => {
    const wrapper = mountComponent({
      options: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }],
    })
    const map = wrapper.vm.$.setupState.map
    expect(map[1]).toEqual({ id: 1, name: 'A' })
    expect(map[2]).toEqual({ id: 2, name: 'B' })
  })

  it('does not emit click when disabled', async () => {
    const wrapper = mountComponent({ disabled: true })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('handleRemoveTag removes an item and emits change', () => {
    const wrapper = mountComponent({
      selectedItems: [1, 2, 3],
    })
    wrapper.vm.$.setupState.handleRemoveTag(2)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toEqual([1, 3])
  })

  it('handleMouseEnter sets isActiveHover when items selected', () => {
    const wrapper = mountComponent({ selectedItems: [1] })
    wrapper.vm.$.setupState.handleMouseEnter()
    expect(wrapper.vm.$.setupState.isActiveHover).toBe(true)
  })

  it('handleMouseExit resets isActiveHover', () => {
    const wrapper = mountComponent({ selectedItems: [1] })
    wrapper.vm.$.setupState.handleMouseEnter()
    wrapper.vm.$.setupState.handleMouseExit()
    expect(wrapper.vm.$.setupState.isActiveHover).toBe(false)
  })

  it('does not set hover when disabled', () => {
    const wrapper = mountComponent({ disabled: true, selectedItems: [1] })
    wrapper.vm.$.setupState.handleMouseExit()
    expect(wrapper.vm.$.setupState.isActiveHover).toBe(false)
  })
})
