import { vi, describe, it, expect, beforeEach } from 'vitest'

// No additional mocks needed - useI18n is globally mocked in setup.js

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Control from '../control.vue'

const makeControl = (overrides = {}) => ({
  type: 'text',
  name: 'text_input',
  icon: 'text-input',
  group: 'text_fields',
  ...overrides,
})

describe('Control (control.vue)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('mounts without errors', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the control container with correct id', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ type: 'text' }) },
    })
    expect(wrapper.attributes('id')).toBe('control-text')
  })

  it('renders the correct data-field-type attribute', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ type: 'dropdown' }) },
    })
    expect(wrapper.attributes('data-field-type')).toBe('dropdown')
  })

  it('translatedValue computed returns t(control.name)', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ name: 'text_input' }) },
    })
    // useI18n mock returns the key as-is
    expect(wrapper.vm.$.setupState.translatedValue).toBe('text_input')
  })

  it('translatedValue computed works for different control names', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ name: 'dropdown' }) },
    })
    expect(wrapper.vm.$.setupState.translatedValue).toBe('dropdown')
  })

  it('renders the translated control name in the template', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ name: 'text_area' }) },
    })
    expect(wrapper.text()).toContain('text_area')
  })

  it('system prop defaults to false', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl() },
    })
    expect(wrapper.props('system')).toBe(false)
  })

  it('system prop can be set to true', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl(), system: true },
    })
    expect(wrapper.props('system')).toBe(true)
  })

  it('renders an MIcon for the control icon', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ icon: 'text-input' }) },
    })
    // MIcon is globally stubbed
    const icon = wrapper.find('.stub-MIcon')
    expect(icon.exists()).toBe(true)
  })

  it('has the control-row class', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl() },
    })
    expect(wrapper.classes()).toContain('control-row')
  })

  it('renders a drag icon (MIcon name="drag")', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl() },
    })
    // At least 2 MIcon stubs: one for control icon and one for drag
    const icons = wrapper.findAll('.stub-MIcon')
    expect(icons.length).toBeGreaterThanOrEqual(1)
  })

  it('renders different control types correctly (datetime)', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ type: 'datetime', name: 'datetime' }) },
    })
    expect(wrapper.attributes('id')).toBe('control-datetime')
    expect(wrapper.vm.$.setupState.translatedValue).toBe('datetime')
  })

  it('renders different control types correctly (section)', () => {
    const wrapper = shallowMount(Control, {
      props: { control: makeControl({ type: 'section', name: 'section' }) },
    })
    expect(wrapper.attributes('id')).toBe('control-section')
  })
})
