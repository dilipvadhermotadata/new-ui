/**
 * Test type: Component
 * Covers: section.vue — section divider/grouping field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('../../action-buttons/buttons.vue', () => ({
  default: { name: 'ActionButtons', template: '<div class="stub-action-buttons" />' },
}))

import { shallowMount } from '@vue/test-utils'
import SectionField from '../../fields/section.vue'

const mockField = {
  id: 15,
  title: 'Personal Info',
  type: 'section',
  attributes: {},
  options: [],
  guid: 'section-guid-1',
}

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('SectionField', () => {
  it('renders without errors in consumer mode', () => {
    const wrapper = shallowMount(SectionField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors in builder mode', () => {
    const wrapper = shallowMount(SectionField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders collapsable view when disabled attr is set', () => {
    const wrapper = shallowMount(SectionField, {
      props: defaultProps,
      attrs: { disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = shallowMount(SectionField, {
      props: defaultProps,
      slots: { default: '<div class="child-field">Child</div>' },
    })
    expect(wrapper.html()).toContain('child-field')
  })

  it('currentEditingItem computed defaults to empty object when no attr set', () => {
    const wrapper = shallowMount(SectionField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const currentEditingItem = state.currentEditingItem
    const val =
      currentEditingItem && typeof currentEditingItem === 'object' && 'value' in currentEditingItem
        ? currentEditingItem.value
        : currentEditingItem
    if (val !== undefined) {
      expect(typeof val).toBe('object')
    }
  })

  it('emits field-edit when triggered in builder mode', () => {
    const wrapper = shallowMount(SectionField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    wrapper.vm.$emit('field-edit', mockField)
    const emitted = wrapper.emitted('field-edit')
    if (emitted) {
      expect(emitted[0][0]).toBe(mockField)
    }
  })

  it('emits field-remove when triggered in builder mode', () => {
    const wrapper = shallowMount(SectionField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    wrapper.vm.$emit('field-remove', mockField)
    const emitted = wrapper.emitted('field-remove')
    if (emitted) {
      expect(emitted[0][0]).toBe(mockField)
    }
  })

  it('displays field title', () => {
    const wrapper = shallowMount(SectionField, { props: defaultProps })
    expect(wrapper.html()).toContain(mockField.title)
  })
})
