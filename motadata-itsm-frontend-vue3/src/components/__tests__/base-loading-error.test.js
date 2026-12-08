import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoLoadError from '../_base-loading-error.vue'

describe('FlotoLoadError', () => {
  const globalMocks = {
    $t: (key) => key,
  }

  function mountComponent(options = {}) {
    return shallowMount(FlotoLoadError, {
      global: { mocks: globalMocks },
      ...options,
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders h1 by default', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('h1').exists()).toBe(true)
    expect(wrapper.find('h5').exists()).toBe(false)
  })

  it('renders h5 when size attr is small', () => {
    const wrapper = mountComponent({
      attrs: { size: 'small' },
    })
    expect(wrapper.find('h5').exists()).toBe(true)
    expect(wrapper.find('h1').exists()).toBe(false)
  })

  it('displays default error_loading_message', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('error_loading_message')
  })

  it('displays custom message when message prop is set', () => {
    const wrapper = mountComponent({
      props: { message: 'Something went wrong' },
    })
    expect(wrapper.text()).toContain('Something went wrong')
    expect(wrapper.text()).not.toContain('error_loading_message')
  })

  it('displays authorization_error when authorizationError is true', () => {
    const wrapper = mountComponent({
      props: { authorizationError: true },
    })
    expect(wrapper.text()).toContain('authorization_error')
    expect(wrapper.text()).not.toContain('error_loading_message')
  })

  it('hides default slot when authorizationError is true', () => {
    const wrapper = mountComponent({
      props: { authorizationError: true },
      slots: { default: '<button class="retry-btn">Retry</button>' },
    })
    expect(wrapper.find('.retry-btn').exists()).toBe(false)
  })

  it('shows default slot when authorizationError is false', () => {
    const wrapper = mountComponent({
      props: { authorizationError: false },
      slots: { default: '<button class="retry-btn">Retry</button>' },
    })
    expect(wrapper.find('.retry-btn').exists()).toBe(true)
  })

  it('applies mt-4 class when useMarginTop is true (default)', () => {
    const wrapper = mountComponent()
    const heading = wrapper.find('h1')
    expect(heading.classes()).toContain('mt-4')
  })

  it('does not apply mt-4 class when useMarginTop is false', () => {
    const wrapper = mountComponent({
      props: { useMarginTop: false },
    })
    const heading = wrapper.find('h1')
    expect(heading.classes()).not.toContain('mt-4')
  })

  it('renders MIcon with exclamation-circle', () => {
    const wrapper = mountComponent()
    const icon = wrapper.find('.stub-MIcon')
    expect(icon.exists()).toBe(true)
  })

  it('has text-secondary-red class on heading', () => {
    const wrapper = mountComponent()
    const heading = wrapper.find('h1')
    expect(heading.classes()).toContain('text-secondary-red')
  })
})
