import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import EditorButton from '../editor-button.vue'

describe('EditorButton', () => {
  // Use a real-ish MTooltip stub that exposes both trigger and default slots
  const stubs = {
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
    },
    MButton: {
      name: 'MButton',
      inheritAttrs: true,
      template: '<button class="stub-MButton" v-bind="$attrs"><slot /></button>',
    },
  }

  it('renders without errors', () => {
    const wrapper = mount(EditorButton, {
      props: { title: 'Bold' },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MTooltip with title', () => {
    const wrapper = mount(EditorButton, {
      props: { title: 'Bold' },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('Bold')
  })

  it('renders MButton with aria-label equal to title', () => {
    const wrapper = mount(EditorButton, {
      props: { title: 'Italic' },
      global: { stubs },
    })
    const btn = wrapper.find('.stub-MButton')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('aria-label')).toBe('Italic')
  })

  it('renders slot content inside MButton', () => {
    const wrapper = mount(EditorButton, {
      props: { title: 'Bold' },
      slots: { default: '<span class="icon-bold">B</span>' },
      global: { stubs },
    })
    expect(wrapper.find('.icon-bold').exists()).toBe(true)
  })

  it('allows custom trigger slot', () => {
    const wrapper = mount(EditorButton, {
      props: { title: 'Custom' },
      slots: { trigger: '<button class="custom-trigger">Custom</button>' },
      global: { stubs },
    })
    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
  })

  it('fires a click handler exactly once per click (no attr fallthrough double-bind)', async () => {
    const onClick = vi.fn()
    const wrapper = mount(EditorButton, {
      props: { title: 'Bold' },
      attrs: { onClick },
      global: { stubs },
    })
    await wrapper.find('.stub-MButton').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
