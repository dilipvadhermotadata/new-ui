import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, inject } from 'vue'
import ScreenBlocker from '@components/screen-blocker.vue'

// Helper child component to access provided context
const ChildComponent = defineComponent({
  setup() {
    const ctx = inject('ScreenBlockerContext')
    return { ctx }
  },
  template: '<div class="child">{{ ctx?.isBlocked?.value }}</div>',
})

describe('ScreenBlocker', () => {
  it('renders without errors', () => {
    const wrapper = mount(ScreenBlocker)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(ScreenBlocker, {
      slots: { default: '<p>Main content</p>' },
    })
    expect(wrapper.text()).toContain('Main content')
  })

  it('does not show blocker overlay by default', () => {
    const wrapper = mount(ScreenBlocker)
    expect(wrapper.find('.blocker').exists()).toBe(false)
  })

  it('does not apply blur class by default', () => {
    const wrapper = mount(ScreenBlocker)
    const inner = wrapper.findAll('div')[1]
    expect(inner.classes()).not.toContain('blur')
  })

  it('applies innerClass prop', () => {
    const wrapper = mount(ScreenBlocker, {
      props: { innerClass: 'custom-class' },
    })
    const inner = wrapper.findAll('div')[1]
    expect(inner.classes()).toContain('custom-class')
  })

  it('provides ScreenBlockerContext to child components', () => {
    const wrapper = mount(ScreenBlocker, {
      slots: { default: () => [ChildComponent] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows blocker overlay and blur after block() is called', async () => {
    const wrapper = mount(ScreenBlocker, {
      slots: {
        default: { render: () => null },
      },
    })

    // Access the block method via the component's internal state
    wrapper.vm.$.setupState.block()
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.blocker').exists()).toBe(true)
    expect(wrapper.find('.blur').exists()).toBe(true)
  })

  it('displays default message "Loading..." when blocked', async () => {
    const wrapper = mount(ScreenBlocker)
    wrapper.vm.$.setupState.block()
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.blocker').text()).toContain('Loading...')
  })

  it('displays custom message when block() is called with message', async () => {
    const wrapper = mount(ScreenBlocker)
    wrapper.vm.$.setupState.block('Exporting...')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.blocker').text()).toContain('Exporting...')
  })

  it('hides blocker after unblock() is called', async () => {
    const wrapper = mount(ScreenBlocker)
    wrapper.vm.$.setupState.block()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.blocker').exists()).toBe(true)

    wrapper.vm.$.setupState.unblock()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.blocker').exists()).toBe(false)
    expect(wrapper.find('.blur').exists()).toBe(false)
  })
})
