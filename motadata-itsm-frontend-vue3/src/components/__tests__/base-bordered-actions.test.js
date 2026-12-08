import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoBorderedActions from '../_base-bordered-actions.vue'

describe('FlotoBorderedActions', () => {
  function mountComponent(options = {}) {
    return shallowMount(FlotoBorderedActions, options)
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders default slot content', () => {
    const wrapper = mountComponent({
      slots: { default: '<div class="child">Content</div>' },
    })
    expect(wrapper.find('.child').exists()).toBe(true)
    expect(wrapper.find('.child').text()).toBe('Content')
  })

  it('renders actions slot when not disabled', () => {
    const wrapper = mountComponent({
      props: { disabled: false, active: true },
      slots: {
        actions: '<button class="action-btn">Edit</button>',
        default: '<div>Content</div>',
      },
    })
    expect(wrapper.find('.action-btn').exists()).toBe(true)
  })

  it('hides actions div when disabled', () => {
    const wrapper = mountComponent({
      props: { disabled: true },
      slots: {
        actions: '<button class="action-btn">Edit</button>',
        default: '<div>Content</div>',
      },
    })
    // When disabled, the v-if="!disabled" removes the actions container
    expect(wrapper.find('.action-btn').exists()).toBe(false)
  })

  it('has active class when active is true and not disabled', () => {
    const wrapper = mountComponent({
      props: { active: true, disabled: false },
    })
    expect(wrapper.classes()).toContain('active')
  })

  it('does not have active class when not active and mouse not hovering', () => {
    const wrapper = mountComponent({
      props: { active: false, disabled: false },
    })
    expect(wrapper.classes()).not.toContain('active')
  })

  it('does not have active class when disabled even if active', () => {
    const wrapper = mountComponent({
      props: { active: true, disabled: true },
    })
    expect(wrapper.classes()).not.toContain('active')
  })

  it('toggles active on mouseenter and mouseleave', async () => {
    const wrapper = mountComponent({
      props: { disabled: false },
    })
    // Initially no active class
    expect(wrapper.classes()).not.toContain('active')

    // Mouse enter triggers active state
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('active')

    // Mouse leave removes active state
    await wrapper.trigger('mouseleave')
    expect(wrapper.classes()).not.toContain('active')
  })

  it('does not toggle active on mouseenter when disabled', async () => {
    const wrapper = mountComponent({
      props: { disabled: true },
    })
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).not.toContain('active')
  })

  it('renders control-action-div when size is small and active', () => {
    const wrapper = mountComponent({
      props: { size: 'small', active: true, disabled: false },
    })
    const actionsDiv = wrapper.find('.control-action-div')
    expect(actionsDiv.exists()).toBe(true)
  })

  it('renders control-action-div when size is default and active', () => {
    const wrapper = mountComponent({
      props: { size: 'default', active: true, disabled: false },
    })
    const actionsDiv = wrapper.find('.control-action-div')
    expect(actionsDiv.exists()).toBe(true)
  })

  it('has active class when active and not disabled', () => {
    const wrapper = mountComponent({
      props: { active: true, disabled: false },
    })
    expect(wrapper.classes()).toContain('active')
  })

  it('does not have active class when not active', () => {
    const wrapper = mountComponent({
      props: { active: false, disabled: false },
    })
    expect(wrapper.classes()).not.toContain('active')
  })

  it('does not have action-hidden class when not disabled', () => {
    const wrapper = mountComponent({
      props: { disabled: false },
    })
    expect(wrapper.classes()).not.toContain('action-hidden')
  })

  it('has action-hidden class when disabled', () => {
    const wrapper = mountComponent({
      props: { disabled: true },
    })
    expect(wrapper.classes()).toContain('action-hidden')
  })
})
